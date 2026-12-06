// Display helpers for the target-file lists on the landing page (docs/PRD.md §3 target files).
// Pure: derives everything from GATEKEEPER_TARGET_FILES so the UI never drifts from the prompt.
import { GATEKEEPER_TARGET_FILES, type TargetFile } from "./gatekeeper-prompt";

export interface TargetFileEntry {
  /** Full path, e.g. `docs/PRD.md`. */
  path: string;
  /** File name without its folder, e.g. `PRD.md`. */
  name: string;
}

export interface TargetFileGroup {
  /** Folder with a trailing slash, e.g. `docs/`; `null` for files at the project root. */
  folder: string | null;
  files: TargetFileEntry[];
}

/** Groups files by their folder, keeping the order in which each folder (and each file) first appears. */
export function groupTargetFiles(files: readonly TargetFile[] = GATEKEEPER_TARGET_FILES): TargetFileGroup[] {
  const groups = new Map<string | null, TargetFileGroup>();
  for (const file of files) {
    const slash = file.path.lastIndexOf("/");
    const folder = slash === -1 ? null : file.path.slice(0, slash + 1);
    let group = groups.get(folder);
    if (!group) {
      group = { folder, files: [] };
      groups.set(folder, group);
    }
    group.files.push({ path: file.path, name: file.path.slice(slash + 1) });
  }
  return [...groups.values()];
}

const byName = (a: string, b: string) => {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * Orders groups the way a code editor's file explorer does: folders first, then root files,
 * each sorted by name (case-insensitive). Returns new arrays; the input is not changed.
 */
export function sortForExplorer(groups: readonly TargetFileGroup[]): TargetFileGroup[] {
  const sorted = groups.map((group) => ({ ...group, files: [...group.files].sort((a, b) => byName(a.name, b.name)) }));
  const folders = sorted.filter((g) => g.folder !== null).sort((a, b) => byName(a.folder as string, b.folder as string));
  const root = sorted.filter((g) => g.folder === null);
  return [...folders, ...root];
}
