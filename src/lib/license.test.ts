import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "..", "..");

describe("LICENSE", () => {
  it("public/LICENSE.txt is a byte-for-byte copy of LICENSE", () => {
    const license = fs.readFileSync(path.join(root, "LICENSE"));
    const published = fs.readFileSync(path.join(root, "public", "LICENSE.txt"));
    expect(license.length).toBeGreaterThan(0);
    expect(published.equals(license)).toBe(true);
  });
});
