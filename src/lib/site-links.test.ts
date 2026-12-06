import { describe, expect, it } from "vitest";
import {
  CONTACT_EMAIL,
  GITHUB_LABEL,
  GITHUB_URL,
  LINKEDIN_LABEL,
  LINKEDIN_URL,
  MAILTO_HREF,
} from "./site-links";

describe("site links", () => {
  it("has the exact destinations", () => {
    expect(GITHUB_URL).toBe("https://github.com/Devid7733/Before_Agents");
    expect(CONTACT_EMAIL).toBe("loemdevid10@gmail.com");
    expect(MAILTO_HREF).toBe("mailto:loemdevid10@gmail.com");
    expect(LINKEDIN_URL).toBe("https://www.linkedin.com/in/devid-loem");
  });

  it("shows the repository and profile as host-less text matching their URLs", () => {
    expect(GITHUB_URL.endsWith(`/${GITHUB_LABEL}`)).toBe(true);
    expect(LINKEDIN_URL).toBe(`https://www.${LINKEDIN_LABEL}`);
  });

  it("uses https for the external pages", () => {
    expect(new URL(GITHUB_URL).protocol).toBe("https:");
    expect(new URL(LINKEDIN_URL).protocol).toBe("https:");
  });
});
