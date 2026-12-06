import { describe, expect, it } from "vitest";
import { GATEKEEPER_TARGET_FILES } from "./gatekeeper-prompt";
import { groupTargetFiles, sortForExplorer } from "./target-files";

describe("groupTargetFiles with the real target files", () => {
  const groups = groupTargetFiles();

  it("puts the root START.md first, then the docs/ folder", () => {
    expect(groups.map((g) => g.folder)).toEqual([null, "docs/"]);
    expect(groups[0].files.map((f) => f.path)).toEqual(["START.md"]);
  });

  it("lists the six docs in prompt order with folder-less names", () => {
    expect(groups[1].files.map((f) => f.name)).toEqual([
      "PRD.md",
      "FLOWS.md",
      "ARCHITECTURE.md",
      "SCHEMA.md",
      "PLAN.md",
      "AGENTS_SETUP.md",
    ]);
  });

  it("covers every target file exactly once", () => {
    const paths = groups.flatMap((g) => g.files.map((f) => f.path));
    expect(paths).toHaveLength(7);
    expect(paths).toEqual(GATEKEEPER_TARGET_FILES.map((f) => f.path));
  });
});

describe("groupTargetFiles with a custom list", () => {
  it("keeps first-appearance order and groups a late root file with the root group", () => {
    const groups = groupTargetFiles([
      { path: "docs/a/One.md", purpose: "one" },
      { path: "Root.md", purpose: "root" },
      { path: "docs/a/Two.md", purpose: "two" },
      { path: "docs/Three.md", purpose: "three" },
    ]);
    expect(groups.map((g) => g.folder)).toEqual(["docs/a/", null, "docs/"]);
    expect(groups[0].files.map((f) => f.name)).toEqual(["One.md", "Two.md"]);
    expect(groups[1].files).toEqual([{ path: "Root.md", name: "Root.md" }]);
  });

  it("returns no groups for an empty list", () => {
    expect(groupTargetFiles([])).toEqual([]);
  });
});

describe("sortForExplorer", () => {
  const entry = (path: string) => ({ path, name: path.slice(path.lastIndexOf("/") + 1) });
  const groups = [
    { folder: null, files: [entry("zeta.md"), entry("Alpha.md"), entry("beta.md")] },
    { folder: "docs/", files: [entry("docs/b.md"), entry("docs/A.md")] },
    { folder: "Assets/", files: [entry("Assets/x.md")] },
  ];

  it("puts folders first (alphabetical, case-insensitive), then the root files", () => {
    expect(sortForExplorer(groups).map((g) => g.folder)).toEqual(["Assets/", "docs/", null]);
  });

  it("sorts files case-insensitively within each group", () => {
    const sorted = sortForExplorer(groups);
    expect(sorted.find((g) => g.folder === null)?.files.map((f) => f.name)).toEqual(["Alpha.md", "beta.md", "zeta.md"]);
    expect(sorted.find((g) => g.folder === "docs/")?.files.map((f) => f.name)).toEqual(["A.md", "b.md"]);
  });

  it("does not mutate its input", () => {
    const copy = structuredClone(groups);
    const sorted = sortForExplorer(groups);
    expect(groups).toEqual(copy);
    expect(sorted).not.toBe(groups);
    expect(sorted[0].files).not.toBe(groups[2].files);
  });

  it("returns [] for no groups", () => {
    expect(sortForExplorer([])).toEqual([]);
  });

  it("orders the real target files as docs/ then START.md", () => {
    const sorted = sortForExplorer(groupTargetFiles());
    expect(sorted.map((g) => g.folder)).toEqual(["docs/", null]);
    expect(sorted[0].files.map((f) => f.name)).toEqual(["AGENTS_SETUP.md", "ARCHITECTURE.md", "FLOWS.md", "PLAN.md", "PRD.md", "SCHEMA.md"]);
  });
});
