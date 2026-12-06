/** A Markdown line; `false`/`null`/`undefined` are dropped so lines can be conditional. "" is a blank line. */
export type Line = string | false | null | undefined;

/** Joins lines into a Markdown document that ends with exactly one newline. */
export function md(...lines: Line[]): string {
  return `${lines.filter((l): l is string => typeof l === "string").join("\n")}\n`;
}

export function fence(lang: string, body: string): string {
  return ["```" + lang, body, "```"].join("\n");
}

/** "A", "A and B", "A, B, and C" */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

export const code = (value: string) => `\`${value}\``;
