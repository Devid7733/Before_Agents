// Ids of the landing sections that links jump to, and root-relative site paths.
// Pure: no window access, so it works in server components, tests and the static export.

/** Id of the setup section ("Generate your prompt") that every "Start setup" link targets. */
export const SETUP_SECTION_ID = "setup";

/** Id of the "How it works" section. */
export const HOW_IT_WORKS_SECTION_ID = "how-it-works";

/** Id of the FAQ section sitting between #setup and #contact. */
export const FAQ_SECTION_ID = "faq";

/**
 * Id of the Contact section. It sits outside the two-step Configurator (on both steps), so it is not
 * one of the setup-step sections that send the prompt step back to setup.
 */
export const CONTACT_SECTION_ID = "contact";

/**
 * Turns a root-relative path ("/#setup", "/LICENSE.txt") into a link href that also works under a
 * deploy base path. The base path comes from NEXT_PUBLIC_BASE_PATH, which Next inlines at build time;
 * it is unset today, so paths stay as given. Plain `<a>` tags do not get Next's `basePath` added,
 * so links outside `next/link` go through this helper.
 */
export function sitePath(path: string, basePath: string = process.env.NEXT_PUBLIC_BASE_PATH ?? ""): string {
  if (!path.startsWith("/")) throw new Error(`sitePath expects a root-relative path, got "${path}"`);
  const base = basePath.trim().replace(/\/+$/, "");
  if (base === "") return path;
  return `${base.startsWith("/") ? base : `/${base}`}${path}`;
}

/** Root-relative links shared by the header nav and the footer (they also work from the 404 page). */
export const HOW_IT_WORKS_HREF = sitePath(`/#${HOW_IT_WORKS_SECTION_ID}`);
export const SETUP_HREF = sitePath(`/#${SETUP_SECTION_ID}`);
export const FAQ_HREF = sitePath(`/#${FAQ_SECTION_ID}`);
export const CONTACT_HREF = sitePath(`/#${CONTACT_SECTION_ID}`);
export const LICENSE_HREF = sitePath("/LICENSE.txt");

/**
 * The section id a link jumps to when it points at one of `sectionIds` on the current page
 * (same origin and path, any query), else null. `href` may be relative; it resolves against `pageHref`.
 */
export function samePageSectionId(href: string, pageHref: string, sectionIds: readonly string[]): string | null {
  let target: URL;
  let page: URL;
  try {
    page = new URL(pageHref);
    target = new URL(href, page);
  } catch {
    return null;
  }
  if (target.origin !== page.origin || target.pathname !== page.pathname) return null;
  let id: string;
  try {
    id = decodeURIComponent(target.hash.slice(1));
  } catch {
    return null;
  }
  return sectionIds.includes(id) ? id : null;
}
