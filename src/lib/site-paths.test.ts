import { describe, expect, it } from "vitest";
import {
  CONTACT_HREF,
  CONTACT_SECTION_ID,
  FAQ_HREF,
  FAQ_SECTION_ID,
  HOW_IT_WORKS_HREF,
  HOW_IT_WORKS_SECTION_ID,
  LICENSE_HREF,
  samePageSectionId,
  SETUP_HREF,
  SETUP_SECTION_ID,
  sitePath,
} from "./site-paths";

describe("section ids", () => {
  it("are the ids the page anchors use", () => {
    expect(SETUP_SECTION_ID).toBe("setup");
    expect(HOW_IT_WORKS_SECTION_ID).toBe("how-it-works");
    expect(FAQ_SECTION_ID).toBe("faq");
    expect(CONTACT_SECTION_ID).toBe("contact");
  });
});

describe("sitePath", () => {
  it("leaves the path alone with no base path", () => {
    expect(sitePath("/#setup", "")).toBe("/#setup");
    expect(sitePath("/LICENSE.txt", "")).toBe("/LICENSE.txt");
  });

  it("prefixes a base path in every spelling", () => {
    expect(sitePath("/LICENSE.txt", "/repo")).toBe("/repo/LICENSE.txt");
    expect(sitePath("/LICENSE.txt", "repo")).toBe("/repo/LICENSE.txt");
    expect(sitePath("/LICENSE.txt", "/repo/")).toBe("/repo/LICENSE.txt");
    expect(sitePath("/#setup", "/repo//")).toBe("/repo/#setup");
    expect(sitePath("/LICENSE.txt", "  /repo  ")).toBe("/repo/LICENSE.txt");
  });

  it("treats a blank or slash-only base as no base", () => {
    expect(sitePath("/x", "   ")).toBe("/x");
    expect(sitePath("/x", "/")).toBe("/x");
  });

  it("keeps a nested base path", () => {
    expect(sitePath("/x", "/a/b")).toBe("/a/b/x");
  });

  it("throws on a path that is not root-relative", () => {
    expect(() => sitePath("LICENSE.txt", "")).toThrow(/root-relative/);
    expect(() => sitePath("#setup", "/repo")).toThrow(/root-relative/);
    expect(() => sitePath("https://x.test/a", "")).toThrow(/root-relative/);
  });

  it("reads NEXT_PUBLIC_BASE_PATH by default", () => {
    const old = process.env.NEXT_PUBLIC_BASE_PATH;
    try {
      process.env.NEXT_PUBLIC_BASE_PATH = "/site";
      expect(sitePath("/a")).toBe("/site/a");
      delete process.env.NEXT_PUBLIC_BASE_PATH;
      expect(sitePath("/a")).toBe("/a");
    } finally {
      if (old === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH;
      else process.env.NEXT_PUBLIC_BASE_PATH = old;
    }
  });
});

describe("shared hrefs", () => {
  it("are root-relative links built with sitePath", () => {
    expect(HOW_IT_WORKS_HREF).toBe(sitePath("/#how-it-works"));
    expect(SETUP_HREF).toBe(sitePath("/#setup"));
    expect(FAQ_HREF).toBe(sitePath("/#faq"));
    expect(CONTACT_HREF).toBe(sitePath("/#contact"));
    expect(LICENSE_HREF).toBe(sitePath("/LICENSE.txt"));
  });
});

describe("samePageSectionId", () => {
  const page = "http://localhost:3000/";
  const ids = [SETUP_SECTION_ID, HOW_IT_WORKS_SECTION_ID];

  it("returns the id for a same-page absolute or root-relative link", () => {
    expect(samePageSectionId("http://localhost:3000/#setup", page, ids)).toBe("setup");
    expect(samePageSectionId("/#how-it-works", page, ids)).toBe("how-it-works");
  });

  it("accepts a relative #hash resolved against the page", () => {
    expect(samePageSectionId("#setup", page, ids)).toBe("setup");
  });

  it("ignores a query string on the page and the link", () => {
    expect(samePageSectionId("#setup", "http://localhost:3000/?a=1", ids)).toBe("setup");
    expect(samePageSectionId("/?b=2#setup", page, ids)).toBe("setup");
  });

  it("decodes the hash", () => {
    expect(samePageSectionId("/#how%2Dit%2Dworks", page, ids)).toBe("how-it-works");
  });

  it("returns null for another path or origin", () => {
    expect(samePageSectionId("/other#setup", page, ids)).toBeNull();
    expect(samePageSectionId("https://example.com/#setup", page, ids)).toBeNull();
    expect(samePageSectionId("http://localhost:4000/#setup", page, ids)).toBeNull();
    expect(samePageSectionId("/#setup", "http://localhost:3000/docs", ids)).toBeNull();
  });

  it("does not treat #contact as a switch-step section (it is only in the page ids when passed)", () => {
    expect(samePageSectionId("/#contact", page, ids)).toBeNull();
    expect(samePageSectionId("/#contact", page, [...ids, CONTACT_SECTION_ID])).toBe("contact");
  });

  it("returns null for unknown ids and empty or missing hashes", () => {
    expect(samePageSectionId("/#other", page, ids)).toBeNull();
    expect(samePageSectionId("/#", page, ids)).toBeNull();
    expect(samePageSectionId("/", page, ids)).toBeNull();
    expect(samePageSectionId("/#setup", page, [])).toBeNull();
  });

  it("returns null for malformed URLs and bad percent-encoding", () => {
    expect(samePageSectionId("/#setup", "not a url", ids)).toBeNull();
    expect(samePageSectionId("http://[bad", page, ids)).toBeNull();
    expect(samePageSectionId("/#%E0%A4%A", page, ids)).toBeNull();
  });
});
