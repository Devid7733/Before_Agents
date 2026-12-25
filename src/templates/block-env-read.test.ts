import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { AGENT_MODES } from "@/lib/config";
import {
  BLOCK_ENV_READ_NAME,
  BLOCK_ENV_READ_RULE,
  blockEnvReadEntries,
  blockEnvReadScriptPath,
  buildBlockEnvReadScript,
  CODEX_ENV_GUARD_LIMIT,
  renderBlockEnvReadPackage,
} from "./block-env-read";

const SH_CANDIDATES = [
  "C:\\Program Files\\Git\\bin\\sh.exe",
  "C:\\Program Files\\Git\\usr\\bin\\sh.exe",
  "/bin/sh",
  "/usr/bin/sh",
];

const SH_BIN = SH_CANDIDATES.find((candidate) => existsSync(candidate));
const TMP_DIR = SH_BIN ? mkdtempSync(join(tmpdir(), "block-env-read-")) : "";

afterAll(() => {
  if (TMP_DIR) rmSync(TMP_DIR, { recursive: true, force: true });
});

function execHook(
  mode: (typeof AGENT_MODES)[number],
  args: string[],
  payload: string,
  envOverrides: Record<string, string | undefined> = {},
) {
  if (!SH_BIN) throw new Error("No POSIX sh binary found");
  const scriptPath = join(TMP_DIR, `${mode}.sh`);
  writeFileSync(scriptPath, buildBlockEnvReadScript(mode), "utf8");
  const env = { ...process.env, ...envOverrides };
  for (const [k, v] of Object.entries(envOverrides)) {
    if (v === undefined) delete env[k];
  }
  return spawnSync(SH_BIN, [scriptPath, ...args], {
    input: payload,
    encoding: "utf8",
    env,
  });
}

describe("block-env-read package & isolation", () => {
  it("exports name, rule, and Codex limitation", () => {
    expect(BLOCK_ENV_READ_NAME).toBe("block-env-read");
    expect(BLOCK_ENV_READ_RULE).toContain("block-env-read");
    expect(BLOCK_ENV_READ_RULE).toContain(".env.example");
    expect(CODEX_ENV_GUARD_LIMIT).toContain("read_file");
    expect(CODEX_ENV_GUARD_LIMIT).toContain("Bash");
  });

  it("uses the right script path and entries per agent mode", () => {
    expect(blockEnvReadScriptPath("claude")).toBe(".claude/hooks/block-env-read.sh");
    expect(blockEnvReadScriptPath("codex")).toBe(".codex/hooks/block-env-read.sh");
    expect(blockEnvReadScriptPath("antigravity")).toBe(".agents/hooks/block-env-read.sh");
    expect(blockEnvReadScriptPath("multi-agent")).toBe(".agents/hooks/block-env-read.sh");

    expect(blockEnvReadEntries("claude")).toHaveLength(1);
    expect(blockEnvReadEntries("claude")[0].command).toBe(
      'bash "$CLAUDE_PROJECT_DIR/.claude/hooks/block-env-read.sh"',
    );
    expect(blockEnvReadEntries("codex")[0].matcher).toBe("Bash|mcp__.*");
    expect(blockEnvReadEntries("antigravity")[0].matcher).toBe(
      "read_file|view_file|run_command|grep_search",
    );
    const multi = blockEnvReadEntries("multi-agent");
    expect(multi.map((e) => e.tool)).toEqual(["claude", "codex", "antigravity"]);
    expect(multi[0].command).toContain('block-env-read.sh" claude');
    expect(multi[1].command).toContain('block-env-read.sh" codex');
    expect(multi[2].command).toContain('block-env-read.sh" antigravity');
  });

  it("keeps single-agent scripts and packages free of other tools' names/paths", () => {
    const claudePkg = renderBlockEnvReadPackage("claude");
    expect(claudePkg).not.toContain(".agents/");
    expect(claudePkg).not.toContain(".codex/");
    expect(claudePkg).not.toContain("codex");
    expect(claudePkg).not.toContain("antigravity");
    expect(claudePkg).not.toContain("OpenAI Codex limitation");

    const codexPkg = renderBlockEnvReadPackage("codex");
    expect(codexPkg).not.toContain(".claude/");
    expect(codexPkg).not.toContain(".agents/");
    expect(codexPkg).not.toContain("claude");
    expect(codexPkg).not.toContain("antigravity");
    expect(codexPkg).toContain(CODEX_ENV_GUARD_LIMIT);

    const agPkg = renderBlockEnvReadPackage("antigravity");
    expect(agPkg).not.toContain(".claude/");
    expect(agPkg).not.toContain(".codex/");
    expect(agPkg).not.toContain("claude");
    expect(agPkg).not.toContain("codex");
    expect(agPkg).not.toContain("exit 2");
    expect(agPkg).not.toContain("OpenAI Codex limitation");

    const multiPkg = renderBlockEnvReadPackage("multi-agent");
    expect(multiPkg).toContain(CODEX_ENV_GUARD_LIMIT);
    expect(multiPkg).toContain("claude|codex|antigravity");
  });

  it("builds valid config JSON snippets for every mode", () => {
    for (const mode of AGENT_MODES) {
      const pkg = renderBlockEnvReadPackage(mode);
      const jsonBlocks = [...pkg.matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) =>
        JSON.parse(m[1]),
      );
      expect(jsonBlocks).toHaveLength(blockEnvReadEntries(mode).length);
      for (const parsed of jsonBlocks) {
        if ("hooks" in parsed) {
          expect(parsed.hooks.PreToolUse[0].hooks[0].timeout).toBe(5);
        } else {
          expect(parsed[BLOCK_ENV_READ_NAME].enabled).toBe(true);
          expect(parsed[BLOCK_ENV_READ_NAME].PreToolUse[0].hooks[0].timeout).toBe(5);
        }
      }
    }
  });
});

describe.skipIf(!SH_BIN)("block-env-read.sh runtime execution", () => {
  const blockedCases = [
    ["claude .env", "claude", [], JSON.stringify({ tool_input: { file_path: ".env" } })],
    [
      "claude .env.local",
      "claude",
      [],
      JSON.stringify({ tool_input: { file_path: ".env.local" } }),
    ],
    [
      "claude nested Windows path",
      "claude",
      [],
      JSON.stringify({ tool_input: { file_path: "apps\\web\\.env.production" } }),
    ],
    [
      "claude glob .env*",
      "claude",
      [],
      JSON.stringify({ tool_input: { pattern: ".env*" } }),
    ],
    [
      "claude uppercase .ENV",
      "claude",
      [],
      JSON.stringify({ tool_input: { command: "cat .ENV" } }),
    ],
    [
      "claude .env.local.bak",
      "claude",
      [],
      JSON.stringify({ tool_input: { file_path: ".env.local.bak" } }),
    ],
    [
      "claude .env.example.local",
      "claude",
      [],
      JSON.stringify({ tool_input: { file_path: ".env.example.local" } }),
    ],
    [
      "claude .env.example and .env",
      "claude",
      [],
      JSON.stringify({ tool_input: { command: "cat .env.example && cat .env" } }),
    ],
    [
      "codex Bash .env",
      "codex",
      [],
      JSON.stringify({ tool_name: "Bash", tool_input: { command: "cat .env" } }),
    ],
    [
      "codex mcp__ .env.staging",
      "codex",
      [],
      JSON.stringify({ tool_name: "mcp__fs_read", tool_input: { path: "apps/api/.env.staging" } }),
    ],
    [
      "malformed JSON with .env (fail closed)",
      "claude",
      [],
      "{not json .env",
    ],
  ] as const;

  it.each(blockedCases)("blocks %s with exit 2 and stderr", (_label, mode, args, payload) => {
    const res = execHook(mode, [...args], payload);
    expect(res.stderr).toContain("AI agents may not read .env secret files");
    expect(res.status).toBe(2);
  });

  const allowedCases = [
    [
      "claude .env.example",
      "claude",
      [],
      JSON.stringify({ tool_input: { file_path: ".env.example" } }),
    ],
    [
      "claude .env.sample",
      "claude",
      [],
      JSON.stringify({ tool_input: { file_path: "apps/web/.env.sample" } }),
    ],
    [
      "claude .env.template",
      "claude",
      [],
      JSON.stringify({ tool_input: { file_path: ".env.template" } }),
    ],
    [
      "claude .env.dist",
      "claude",
      [],
      JSON.stringify({ tool_input: { file_path: ".env.dist" } }),
    ],
    [
      "claude process.env reference",
      "claude",
      [],
      JSON.stringify({ tool_input: { command: "rg process.env.PORT src/" } }),
    ],
    [
      "codex Bash .env.example",
      "codex",
      [],
      JSON.stringify({ tool_name: "Bash", tool_input: { command: "cat .env.example" } }),
    ],
    [
      "malformed JSON without .env",
      "claude",
      [],
      "{not json readme.md",
    ],
    [
      "valid JSON null payload",
      "claude",
      [],
      "null",
    ],
  ] as const;

  it.each(allowedCases)("allows %s with exit 0", (_label, mode, args, payload) => {
    const res = execHook(mode, [...args], payload);
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
  });

  it("antigravity always exits 0 with decision JSON", () => {
    const deny = execHook(
      "antigravity",
      [],
      JSON.stringify({ toolCall: { args: { AbsolutePath: "/repo/apps/web/.env.local" } } }),
    );
    expect(deny.status).toBe(0);
    expect(JSON.parse(deny.stdout).decision).toBe("deny");
    expect(JSON.parse(deny.stdout).reason).toContain("AI agents may not read .env secret files");

    const allow = execHook(
      "antigravity",
      [],
      JSON.stringify({ toolCall: { args: { AbsolutePath: "/repo/.env.example" } } }),
    );
    expect(allow.status).toBe(0);
    expect(JSON.parse(allow.stdout)).toEqual({ decision: "allow" });
  });

  it("multi-agent adapter dispatches claude, codex, and antigravity and rejects bad args", () => {
    const claudeDeny = execHook("multi-agent", ["claude"], JSON.stringify({ tool_input: { file_path: ".env" } }));
    expect(claudeDeny.stderr).toContain("AI agents may not read .env secret files");
    expect(claudeDeny.status).toBe(2);

    const codexDeny = execHook(
      "multi-agent",
      ["codex"],
      JSON.stringify({ tool_name: "Bash", tool_input: { command: "cat .env.prod" } }),
    );
    expect(codexDeny.stderr).toContain("AI agents may not read .env secret files");
    expect(codexDeny.status).toBe(2);

    const agDeny = execHook(
      "multi-agent",
      ["antigravity"],
      JSON.stringify({ toolCall: { args: { CommandLine: "type .env" } } }),
    );
    expect(agDeny.status).toBe(0);
    expect(JSON.parse(agDeny.stdout).decision).toBe("deny");
    expect(JSON.parse(agDeny.stdout).reason).toContain("AI agents may not read .env secret files");

    const agAllow = execHook(
      "multi-agent",
      ["antigravity"],
      JSON.stringify({ toolCall: { args: { Path: ".env.template" } } }),
    );
    expect(agAllow.status).toBe(0);
    expect(JSON.parse(agAllow.stdout)).toEqual({ decision: "allow" });

    const badArg = execHook("multi-agent", ["cursor"], "{}");
    expect(badArg.status).toBe(2);
    expect(badArg.stderr).toContain("claude|codex|antigravity");
  });

  it("POSIX fallback works when node and python3 are unavailable", () => {
    const envOverrides = { PATH: "/usr/bin:/bin" };
    const check = spawnSync(SH_BIN!, ["-c", "command -v node || command -v python3"], {
      encoding: "utf8",
      env: { ...envOverrides, NODE_ENV: process.env.NODE_ENV },
    });
    if (check.status === 0) return;

    expect(
      execHook("claude", [], JSON.stringify({ tool_input: { file_path: ".env.local" } }), envOverrides).status,
    ).toBe(2);
    expect(
      execHook("claude", [], JSON.stringify({ tool_input: { file_path: ".env.example" } }), envOverrides).status,
    ).toBe(0);
    expect(
      execHook("claude", [], JSON.stringify({ tool_input: { file_path: ".env.local.bak" } }), envOverrides).status,
    ).toBe(2);
  });
});
