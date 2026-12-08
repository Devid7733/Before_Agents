const name = "token-efficiency";
const description = "Reduce token waste when reading or searching files, querying structured data, inspecting diffs, or handling verbose tool output.";

export const TOKEN_EFFICIENCY_SKILL = {
  name,
  description,
  markdown: `---
name: ${name}
description: ${description}
---

# Token-Efficient Computer Use

Optimize total cost and time to a verified result. Before calling a tool, check what the current evidence already answers and what the next decision needs. Smaller outputs help when they preserve the evidence. Extra searches, retries, and coordination can erase the savings.

## Read selectively and expand when needed

- Use the harness's filtered reads and searches. Start with filenames, counts, or bounded matches, then read relevant spans and dependencies. Expand when results are ambiguous. A capped or truncated search cannot establish that other matches are absent.
- Use a structural search tool for code patterns and a text search tool for literals, configuration, or logs. Use \`rg\` when available, or a native search tool or PowerShell's \`Select-String\`. In \`rg\`, recursion is the default, \`-r\` means replacement, and \`-m\` limits matches per file. Install a new tool only when repeated use justifies the setup.
- For broad Git changes, start with \`git diff --stat\` or \`git diff --name-only\`, then inspect the relevant files. Read a small, targeted diff directly.

## Query and generate at the source

- Select just the JSON fields you need using a native query tool, \`jq\`, or PowerShell's \`ConvertFrom-Json\` with \`Select-Object\`. Use format-aware tools for YAML, TOML, and XML. Check which \`yq\` implementation is available before using its flags.
- Use \`cut\`, \`awk\`, or PowerShell string operations for simple delimited text. Use a CSV parser, such as PowerShell's \`Import-Csv\`, for quoted fields or embedded newlines. Preserve the structure needed for the task.
- Generate repetitive content, conversions, and mechanical edits with a short script when it is simpler and more reliable. Choose a language available in the current environment.

## Reduce noise without losing evidence

- Use quiet or no-color flags when they preserve failure diagnostics. Save unpredictable or verbose output and read the relevant sections. Reuse logs the harness already saved.
- Check the original command's exit status when capturing or piping output. A successful formatter does not establish that the command succeeded. Keep exact errors, relevant constraints, failed approaches, and paths or URLs that let you recover details. Recheck evidence when the underlying state changes.

## Account for execution overhead

- Run independent calls in parallel when the harness supports it and the task permits it. For dependent commands, use \`&&\` in shells that support it, or check for success before running the next command. In Windows PowerShell, check \`$LASTEXITCODE\` after a native command before proceeding. Respect approval boundaries.
- Prefer completion notifications to polling. When polling is necessary, use metadata or hashes if they answer the question more cheaply than rereading content.
- Delegate substantial, separable work when the task permits it and the expected benefit justifies setup and coordination. Include child-agent usage in the total cost and request conclusions with references to evidence.

## Preserve useful context and cache reuse

Keep prompt prefixes stable where practical and avoid unnecessary changes to prompt-affecting configuration. Cache behavior and pricing vary by provider and model.

Use the harness's compaction or context-management features when needed. Preserve constraints, verified findings, failed attempts, next steps, and references to recoverable details. Judge context reduction by subsequent correctness, retries, total cost, and latency.`,
} as const;
