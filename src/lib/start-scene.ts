// Content for the hero's editor scene, read out of a generated START.md so the illustration never
// drifts from the real template (src/templates/start.ts). Pure: takes the Markdown string.

export interface StartScene {
  /** Every line of START.md, without line endings. */
  lines: string[];
  /** The sentence the user tells their coding agent ("How to Use This File"), without the "> " quote marker. */
  prompt: string;
  /** 1-based line number of that quoted sentence. */
  promptLine: number;
  /** Title of the first step, e.g. "Read Specs & Harness Blueprint". */
  firstStepTitle: string;
  /** 1-based line numbers of the first step's heading and its first bullet. */
  firstStepLines: [number, number];
  /** Files the agent reads first: START.md itself, then the files the first bullet says to read "first". */
  firstReads: string[];
}

const HOW_TO_USE_HEADING = "## How to Use This File";
const FIRST_STEP = /^## Step 1: (.+)$/;
const CODE_SPAN = /`([^`]+)`/g;

/** Reads the prompt sentence and the first step out of START.md. Throws if the template no longer has them. */
export function parseStartScene(startMd: string, fileName = "START.md"): StartScene {
  const lines = startMd.replace(/\r\n?/g, "\n").split("\n");

  const howTo = lines.indexOf(HOW_TO_USE_HEADING);
  const promptIndex = howTo === -1 ? -1 : lines.findIndex((line, i) => i > howTo && line.startsWith("> "));
  if (promptIndex === -1) throw new Error(`START.md has no quoted prompt under "${HOW_TO_USE_HEADING}"`);

  const stepIndex = lines.findIndex((line) => FIRST_STEP.test(line));
  const bullet = lines[stepIndex + 1];
  if (stepIndex === -1 || !bullet?.startsWith("- ")) throw new Error("START.md has no Step 1 with a bullet");

  // "- Read `a` and `b` first, then review …": the files before "first" are read first.
  const firstPart = bullet.split(" first")[0];
  const reads = [...firstPart.matchAll(CODE_SPAN)].map((m) => m[1]);

  return {
    lines,
    prompt: lines[promptIndex].slice(2),
    promptLine: promptIndex + 1,
    firstStepTitle: (FIRST_STEP.exec(lines[stepIndex]) as RegExpExecArray)[1],
    firstStepLines: [stepIndex + 1, stepIndex + 2],
    firstReads: [fileName, ...reads],
  };
}

export type MarkdownLineKind = "heading" | "quote" | "rule" | "text";
export type MarkdownSpanStyle = "plain" | "code" | "bold";

export interface MarkdownSpan {
  text: string;
  style: MarkdownSpanStyle;
}

export interface HighlightedLine {
  kind: MarkdownLineKind;
  spans: MarkdownSpan[];
}

const INLINE = /(`[^`]*`|\*\*[^*]+\*\*)/;

/**
 * Splits one raw Markdown line for editor-style highlighting. The text is kept verbatim
 * (backticks and asterisks stay, as in an editor); only the style of each span is classified.
 */
export function highlightMarkdownLine(line: string): HighlightedLine {
  const kind: MarkdownLineKind = /^#{1,6} /.test(line)
    ? "heading"
    : line.startsWith(">")
      ? "quote"
      : /^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())
        ? "rule"
        : "text";
  const spans = line
    .split(INLINE)
    .filter((part) => part !== "")
    .map<MarkdownSpan>((part) => ({
      text: part,
      style: part.startsWith("`") && part.endsWith("`") && part.length > 1
        ? "code"
        : part.startsWith("**") && part.endsWith("**") && part.length > 4
          ? "bold"
          : "plain",
    }));
  return { kind, spans };
}
