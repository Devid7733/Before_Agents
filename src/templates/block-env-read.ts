import type { AgentMode } from "@/lib/config";
import { artifactTarget, HARNESS_TOOL_LABELS, MODE_TOOLS, type HarnessTool } from "@/lib/harness-targets";
import { code, fence } from "./md";

export const BLOCK_ENV_READ_NAME = "block-env-read";
export const BLOCK_ENV_READ_RULE =
  "Keep `block-env-read` active on `PreToolUse` to block AI reads of `.env` and `.env.*` (allowing `.env.example`, `.env.sample`, `.env.template`, and `.env.dist`).";

export const CODEX_ENV_GUARD_LIMIT =
  "OpenAI Codex limitation: `PreToolUse` hooks only intercept `Bash`, `apply_patch`, and MCP tools (`mcp__*`). Internal `read_file`/`grep` calls bypass `PreToolUse`, so this hook guards shell and MCP `.env` reads only.";

const ALLOW_LIST = [".env.example", ".env.sample", ".env.template", ".env.dist"] as const;

const MATCHERS: Record<HarnessTool, string> = {
  claude: "Read|Grep|Glob|Bash",
  codex: "Bash|mcp__.*",
  antigravity: "read_file|view_file|run_command|grep_search",
};

export function blockEnvReadScriptPath(mode: AgentMode): string {
  const firstTool = MODE_TOOLS[mode][0];
  return artifactTarget(mode, firstTool, "hook").script!.replace("<name>", BLOCK_ENV_READ_NAME);
}

export function blockEnvReadEntries(mode: AgentMode): { tool: HarnessTool; configPath: string; scriptPath: string; matcher: string; command: string }[] {
  const isMulti = mode === "multi-agent";
  return MODE_TOOLS[mode].map((tool) => {
    const target = artifactTarget(mode, tool, "hook");
    const scriptPath = target.script!.replace("<name>", BLOCK_ENV_READ_NAME);
    const arg = isMulti ? ` ${tool}` : "";
    const command =
      tool === "claude"
        ? `bash "$CLAUDE_PROJECT_DIR/${scriptPath}"${arg}`
        : tool === "codex"
          ? `sh "$(git rev-parse --show-toplevel)/${scriptPath}"${arg}`
          : `bash "$(git rev-parse --show-toplevel)/${scriptPath}"${arg}`;
    return { tool, configPath: target.path, scriptPath, matcher: MATCHERS[tool], command };
  });
}

function buildConfigSnippet(tool: HarnessTool, command: string): string {
  const handler = { type: "command", command, timeout: 5 };
  if (tool === "antigravity") {
    return JSON.stringify(
      {
        [BLOCK_ENV_READ_NAME]: {
          enabled: true,
          PreToolUse: [{ matcher: MATCHERS.antigravity, hooks: [handler] }],
        },
      },
      null,
      2,
    );
  }
  return JSON.stringify(
    {
      hooks: {
        PreToolUse: [{ matcher: MATCHERS[tool], hooks: [handler] }],
      },
    },
    null,
    2,
  );
}

function buildNodeExtractor(mode: AgentMode): string {
  if (mode === "claude") {
    return `const ti = data.tool_input || {};
const vals = [ti.file_path, ti.path, ti.pattern, ti.command].filter((v) => typeof v === "string");`;
  }
  if (mode === "codex") {
    return `const ti = data.tool_input || {};
const vals = [];
if (typeof ti.command === "string") vals.push(ti.command);
if (typeof data.tool_name === "string" && data.tool_name.startsWith("mcp__")) vals.push(JSON.stringify(ti));`;
  }
  if (mode === "antigravity") {
    return `const args = (data.toolCall && data.toolCall.args) || {};
const vals = [args.Path, args.AbsolutePath, args.CommandLine, args.SearchPath, args.SearchDirectory, args.Query, args.TargetFile].filter((v) => typeof v === "string");`;
  }
  return `let vals = [];
if (mode === "claude") {
  const ti = data.tool_input || {};
  vals = [ti.file_path, ti.path, ti.pattern, ti.command].filter((v) => typeof v === "string");
} else if (mode === "codex") {
  const ti = data.tool_input || {};
  if (typeof ti.command === "string") vals.push(ti.command);
  if (typeof data.tool_name === "string" && data.tool_name.startsWith("mcp__")) vals.push(JSON.stringify(ti));
} else if (mode === "antigravity") {
  const args = (data.toolCall && data.toolCall.args) || {};
  vals = [args.Path, args.AbsolutePath, args.CommandLine, args.SearchPath, args.SearchDirectory, args.Query, args.TargetFile].filter((v) => typeof v === "string");
}`;
}

function buildPythonExtractor(mode: AgentMode): string {
  if (mode === "claude") {
    return `ti = data.get("tool_input") or {}
vals = [ti.get(k) for k in ("file_path", "path", "pattern", "command") if isinstance(ti.get(k), str)]`;
  }
  if (mode === "codex") {
    return `ti = data.get("tool_input") or {}
vals = []
if isinstance(ti.get("command"), str):
    vals.append(ti["command"])
if isinstance(data.get("tool_name"), str) and data["tool_name"].startswith("mcp__"):
    vals.append(json.dumps(ti))`;
  }
  if (mode === "antigravity") {
    return `args = (data.get("toolCall") or {}).get("args") or {}
vals = [args.get(k) for k in ("Path", "AbsolutePath", "CommandLine", "SearchPath", "SearchDirectory", "Query", "TargetFile") if isinstance(args.get(k), str)]`;
  }
  return `vals = []
if mode == "claude":
    ti = data.get("tool_input") or {}
    vals = [ti.get(k) for k in ("file_path", "path", "pattern", "command") if isinstance(ti.get(k), str)]
elif mode == "codex":
    ti = data.get("tool_input") or {}
    if isinstance(ti.get("command"), str):
        vals.append(ti["command"])
    if isinstance(data.get("tool_name"), str) and data["tool_name"].startswith("mcp__"):
        vals.append(json.dumps(ti))
elif mode == "antigravity":
    args = (data.get("toolCall") or {}).get("args") or {}
    vals = [args.get(k) for k in ("Path", "AbsolutePath", "CommandLine", "SearchPath", "SearchDirectory", "Query", "TargetFile") if isinstance(args.get(k), str)]`;
}

function buildEmitLines(mode: AgentMode): { modeLine: string; blockFn: string; allowFn: string } {
  if (mode === "antigravity") {
    return {
      modeLine: 'MODE="antigravity"',
      blockFn: `emit_block() {
  printf '{"decision":"deny","reason":"%s"}\\n' "$1"
  exit 0
}`,
      allowFn: `emit_allow() {
  printf '{"decision":"allow"}\\n'
  exit 0
}`,
    };
  }
  if (mode === "multi-agent") {
    return {
      modeLine: 'MODE="${1:-}"',
      blockFn: `emit_block() {
  if [ "$MODE" = "antigravity" ]; then
    printf '{"decision":"deny","reason":"%s"}\\n' "$1"
    exit 0
  fi
  printf '%s\\n' "$1" >&2
  exit 2
}`,
      allowFn: `emit_allow() {
  if [ "$MODE" = "antigravity" ]; then
    printf '{"decision":"allow"}\\n'
  fi
  exit 0
}`,
    };
  }
  return {
    modeLine: `MODE="${mode}"`,
    blockFn: `emit_block() {
  printf '%s\\n' "$1" >&2
  exit 2
}`,
    allowFn: `emit_allow() {
  exit 0
}`,
  };
}

/** Self-contained POSIX shell hook script tailored to the selected agent mode (no cross-tool leaks). */
export function buildBlockEnvReadScript(mode: AgentMode): string {
  const { modeLine, blockFn, allowFn } = buildEmitLines(mode);
  const modeCheck =
    mode === "multi-agent"
      ? `case "$MODE" in
  claude|codex|antigravity) ;;
  *)
    printf '%s\\n' "block-env-read: expected tool argument (claude|codex|antigravity)" >&2
    exit 2
    ;;
esac
`
      : "";
  const allowJson = JSON.stringify(ALLOW_LIST);

  return `#!/bin/sh
set -eu

${modeLine}
${modeCheck}REASON="Blocked by block-env-read: AI agents may not read .env secret files (.env.example, .env.sample, .env.template, and .env.dist are allowed)."

${blockFn}

${allowFn}

RAW="$(cat)"

if command -v node >/dev/null 2>&1; then
  STATUS=0
  ENV_GUARD_MODE="$MODE" ENV_GUARD_RAW="$RAW" node - <<'EOF' || STATUS=$?
const mode = process.env.ENV_GUARD_MODE || "";
const raw = process.env.ENV_GUARD_RAW || "";
const allow = new Set(${allowJson});
const envRe = /(^|[\\s\\x22\\x27\\x60=:,;()\\[\\]{}<>|&/\\\\])(\\.env(?:\\.[A-Za-z0-9_.-]+)?)(?=$|[\\s\\x22\\x27\\x60=:,;()\\[\\]{}<>|&/\\\\])/gi;
const globRe = /(^|[\\s\\x22\\x27\\x60=:,;()\\[\\]{}<>|&/\\\\])\\.env[*?]/i;
function hasBlockedEnv(text) {
  if (globRe.test(text)) return true;
  envRe.lastIndex = 0;
  let m;
  while ((m = envRe.exec(text)) !== null) {
    if (!allow.has(m[2].toLowerCase())) return true;
  }
  return false;
}
let data;
try {
  data = JSON.parse(raw);
} catch {
  process.exit(hasBlockedEnv(raw) ? 10 : 0);
}
if (!data || typeof data !== "object") process.exit(0);
${buildNodeExtractor(mode)}
for (const v of vals) {
  if (hasBlockedEnv(v)) process.exit(10);
}
process.exit(0);
EOF
  [ "$STATUS" -eq 10 ] && emit_block "$REASON"
  [ "$STATUS" -ne 0 ] && emit_block "Blocked by block-env-read: failed to inspect tool payload."
  emit_allow
fi

if command -v python3 >/dev/null 2>&1 && python3 -c "import sys" >/dev/null 2>&1; then
  STATUS=0
  ENV_GUARD_MODE="$MODE" ENV_GUARD_RAW="$RAW" python3 - <<'EOF' || STATUS=$?
import json, os, re, sys
mode = os.environ.get("ENV_GUARD_MODE", "")
raw = os.environ.get("ENV_GUARD_RAW", "")
allow = {${ALLOW_LIST.map((x) => JSON.stringify(x)).join(", ")}}
env_re = re.compile(r"(?:^|[\\s\\x22\\x27\\x60=:,;()\\[\\]{}<>|&/\\\\])(\\.env(?:\\.[A-Za-z0-9_.-]+)?)(?=$|[\\s\\x22\\x27\\x60=:,;()\\[\\]{}<>|&/\\\\])", re.I)
glob_re = re.compile(r"(?:^|[\\s\\x22\\x27\\x60=:,;()\\[\\]{}<>|&/\\\\])\\.env[*?]", re.I)
def has_blocked_env(text):
    if glob_re.search(text):
        return True
    for m in env_re.finditer(text):
        if m.group(1).lower() not in allow:
            return True
    return False
try:
    data = json.loads(raw)
except Exception:
    sys.exit(10 if has_blocked_env(raw) else 0)
if not isinstance(data, dict):
    sys.exit(0)
${buildPythonExtractor(mode)}
for v in vals:
    if has_blocked_env(v):
        sys.exit(10)
sys.exit(0)
EOF
  [ "$STATUS" -eq 10 ] && emit_block "$REASON"
  [ "$STATUS" -ne 0 ] && emit_block "Blocked by block-env-read: failed to inspect tool payload."
  emit_allow
fi

LOWER="$(printf '%s' "$RAW" | tr 'A-Z' 'a-z')"
STRIPPED="$(printf '%s' "$LOWER" | sed -E 's/\\.env\\.(example|sample|template|dist)([^a-z0-9_.-]|$)/__allowed__\\2/g')"
if printf '%s' "$STRIPPED" | grep -qE '(^|[^a-z0-9_-])\\.env(\\.[a-z0-9_.-]+|[*?])?([^a-z0-9_.-]|$)'; then
  emit_block "$REASON"
fi
emit_allow
`;
}

export function renderBlockEnvReadPackage(mode: AgentMode): string {
  const entries = blockEnvReadEntries(mode);
  const scriptPath = blockEnvReadScriptPath(mode);
  const includesCodex = MODE_TOOLS[mode].includes("codex");
  const lines = [
    `Required \`PreToolUse\` hook blocking AI reads of \`.env\` and \`.env.*\` while allowing \`.env.example\`, \`.env.sample\`, \`.env.template\`, and \`.env.dist\`. Copy the script verbatim to ${code(scriptPath)} without the outer fence and merge the hook entry below into each tool's config file. Uses \`node\` or \`python3\` (with a POSIX fallback) and fails closed if a \`.env\`-matching payload cannot be parsed.`,
    ...(includesCodex ? ["", `> **Note:** ${CODEX_ENV_GUARD_LIMIT}`] : []),
    "",
    `#### ${code(scriptPath)}`,
    "",
    fence("sh", buildBlockEnvReadScript(mode).trimEnd()),
    "",
    ...entries.flatMap((entry) => [
      `#### ${HARNESS_TOOL_LABELS[entry.tool]} — ${code(entry.configPath)}`,
      "",
      fence("json", buildConfigSnippet(entry.tool, entry.command)),
      "",
    ]),
  ];
  return lines.join("\n").trimEnd();
}
