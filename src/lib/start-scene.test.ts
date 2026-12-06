import { describe, expect, it } from "vitest";
import { buildStartTemplate } from "@/templates/start";
import { highlightMarkdownLine, parseStartScene } from "./start-scene";

const START = buildStartTemplate({ topology: "monorepo", agentMode: "multi-agent" });

describe("parseStartScene on the real START.md template", () => {
  const scene = parseStartScene(START);
  const lines = START.split("\n");

  it("reads the quoted sentence under How to Use This File, without the quote marker", () => {
    const quoted = lines.find((l) => l.startsWith("> "));
    expect(quoted).toBeDefined();
    expect(scene.prompt).toBe((quoted as string).slice(2));
    expect(scene.prompt.startsWith("Read `START.md`")).toBe(true);
  });

  it("gives the 1-based line of that sentence", () => {
    expect(scene.lines[scene.promptLine - 1]).toBe(`> ${scene.prompt}`);
  });

  it("reads the first step title and its heading and bullet lines", () => {
    expect(scene.firstStepTitle).toBe("Read Specs & Harness Blueprint");
    const [heading, bullet] = scene.firstStepLines;
    expect(scene.lines[heading - 1]).toBe("## Step 1: Read Specs & Harness Blueprint");
    expect(bullet).toBe(heading + 1);
    expect(scene.lines[bullet - 1].startsWith("- ")).toBe(true);
  });

  it("lists START.md first, then the files the first bullet reads first", () => {
    expect(scene.firstReads).toEqual(["START.md", "docs/AGENTS_SETUP.md", "docs/ARCHITECTURE.md"]);
  });

  it("uses a custom file name for the first read", () => {
    expect(parseStartScene(START, "OTHER.md").firstReads[0]).toBe("OTHER.md");
  });

  it("works with CRLF line endings and gives the same result", () => {
    const crlf = parseStartScene(START.replace(/\n/g, "\r\n"));
    expect(crlf.prompt).toBe(scene.prompt);
    expect(crlf.promptLine).toBe(scene.promptLine);
    expect(crlf.firstReads).toEqual(scene.firstReads);
    expect(crlf.lines.some((l) => l.includes("\r"))).toBe(false);
  });
});

describe("parseStartScene errors", () => {
  const good = ["## How to Use This File", "> say this", "", "## Step 1: Do it", "- Read `a` and `b` first, then more"].join("\n");

  it("parses a minimal document", () => {
    const scene = parseStartScene(good);
    expect(scene.prompt).toBe("say this");
    expect(scene.promptLine).toBe(2);
    expect(scene.firstStepLines).toEqual([4, 5]);
    expect(scene.firstReads).toEqual(["START.md", "a", "b"]);
  });

  it("throws without the How to Use This File heading", () => {
    expect(() => parseStartScene(good.replace("## How to Use This File", "## Other"))).toThrow(/quoted prompt/);
  });

  it("throws when the heading has no quote after it", () => {
    expect(() => parseStartScene(good.replace("> say this", "say this"))).toThrow(/quoted prompt/);
  });

  it("ignores a quote that comes before the heading", () => {
    expect(() => parseStartScene(["> early", "## Step 1: X", "- Read `a` first", "## How to Use This File"].join("\n"))).toThrow(
      /quoted prompt/,
    );
  });

  it("throws without Step 1", () => {
    expect(() => parseStartScene(good.replace("## Step 1: Do it", "## Step 2: Do it"))).toThrow(/Step 1/);
  });

  it("throws when Step 1 has no bullet right after it", () => {
    expect(() => parseStartScene(good.replace("- Read", "Read"))).toThrow(/Step 1/);
  });
});

describe("highlightMarkdownLine", () => {
  it("classifies headings", () => {
    expect(highlightMarkdownLine("## Step 1: Do it")).toEqual({
      kind: "heading",
      spans: [{ text: "## Step 1: Do it", style: "plain" }],
    });
    expect(highlightMarkdownLine("# Title").kind).toBe("heading");
  });

  it("does not treat a # without a space as a heading", () => {
    expect(highlightMarkdownLine("#hashtag").kind).toBe("text");
  });

  it("classifies quotes", () => {
    expect(highlightMarkdownLine("> Read it").kind).toBe("quote");
  });

  it("classifies horizontal rules", () => {
    expect(highlightMarkdownLine("---").kind).toBe("rule");
    expect(highlightMarkdownLine("***").kind).toBe("rule");
    expect(highlightMarkdownLine("___").kind).toBe("rule");
    expect(highlightMarkdownLine("--").kind).toBe("text");
  });

  it("keeps code spans with their backticks", () => {
    expect(highlightMarkdownLine("Read `START.md` now").spans).toEqual([
      { text: "Read ", style: "plain" },
      { text: "`START.md`", style: "code" },
      { text: " now", style: "plain" },
    ]);
  });

  it("marks bold spans and keeps the asterisks", () => {
    expect(highlightMarkdownLine("a **b** c").spans).toEqual([
      { text: "a ", style: "plain" },
      { text: "**b**", style: "bold" },
      { text: " c", style: "plain" },
    ]);
  });

  it("returns one plain span for plain text", () => {
    expect(highlightMarkdownLine("just words")).toEqual({ kind: "text", spans: [{ text: "just words", style: "plain" }] });
  });

  it("returns no spans for an empty line", () => {
    expect(highlightMarkdownLine("")).toEqual({ kind: "text", spans: [] });
  });

  it("highlights code inside a quote and keeps the text verbatim", () => {
    const line = "> Read `START.md` and **go**";
    const { kind, spans } = highlightMarkdownLine(line);
    expect(kind).toBe("quote");
    expect(spans.map((s) => s.text).join("")).toBe(line);
    expect(spans.map((s) => s.style)).toEqual(["plain", "code", "plain", "bold"]);
  });
});
