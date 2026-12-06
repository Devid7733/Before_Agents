import { describe, expect, it } from "vitest";
import { renderTree } from "./tree";

describe("renderTree", () => {
  it("renders files, directories, nesting, and symlinks in first-seen order", () => {
    const tree = renderTree("<repo-root>/", [
      "START.md",
      "src/",
      "docs/PRD.md",
      "docs/PLAN.md",
      ".agents/skills/handoff/SKILL.md",
      ".claude/skills -> ../.agents/skills",
      ".claude/settings.json",
    ]);
    expect(tree).toBe(
      [
        "<repo-root>/",
        "├── START.md",
        "├── src/",
        "├── docs/",
        "│   ├── PRD.md",
        "│   └── PLAN.md",
        "├── .agents/",
        "│   └── skills/",
        "│       └── handoff/",
        "│           └── SKILL.md",
        "└── .claude/",
        "    ├── skills -> ../.agents/skills",
        "    └── settings.json",
      ].join("\n"),
    );
  });

  it("adds a trailing slash to the root label and dedupes repeated paths", () => {
    expect(renderTree("repo", ["a.md", "a.md"])).toBe("repo/\n└── a.md");
  });

  it("renders just the root for no paths", () => {
    expect(renderTree("repo/", [])).toBe("repo/");
  });
});
