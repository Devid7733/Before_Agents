import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const dir = import.meta.dirname;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

describe("icon.svg", () => {
  const svg = readFileSync(path.join(dir, "icon.svg"), "utf8");

  it("has a square viewBox", () => {
    const match = /viewBox="([^"]+)"/.exec(svg);
    expect(match).not.toBeNull();
    const [, , w, h] = match![1].trim().split(/\s+/).map(Number);
    expect(w).toBeGreaterThan(0);
    expect(w).toBe(h);
  });

  it("adapts to dark browser chrome", () => {
    expect(svg).toContain("prefers-color-scheme");
  });

  it("keeps the centre bar solid (no evenodd fill rule)", () => {
    expect(svg.toLowerCase()).not.toContain("evenodd");
  });
});

describe("favicon.ico", () => {
  const ico = readFileSync(path.join(dir, "favicon.ico"));

  it("starts with an ICO header holding 16, 32 and 48 px entries", () => {
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBe(3);
    // A width/height byte of 0 means 256.
    const sizes = Array.from({ length: count }, (_, i) => {
      const e = 6 + i * 16;
      return [ico[e] || 256, ico[e + 1] || 256];
    });
    expect(sizes).toEqual([
      [16, 16],
      [32, 32],
      [48, 48],
    ]);
  });

  it("stores each entry as a PNG", () => {
    const count = ico.readUInt16LE(4);
    for (let i = 0; i < count; i++) {
      const e = 6 + i * 16;
      const size = ico.readUInt32LE(e + 8);
      const offset = ico.readUInt32LE(e + 12);
      expect(offset + size).toBeLessThanOrEqual(ico.length);
      expect([...ico.subarray(offset, offset + 8)]).toEqual(PNG_SIGNATURE);
    }
  });
});
