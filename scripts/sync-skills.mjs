// Links .claude/skills -> ../.agents/skills (relative symlink).
// Falls back to a recursive copy (fs.cpSync) where symlinks are unavailable
// (e.g. Windows without Developer Mode / admin rights).
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const source = path.join(root, ".agents", "skills");
const target = path.join(root, ".claude", "skills");
const relTarget = path.join("..", ".agents", "skills");

fs.mkdirSync(path.dirname(target), { recursive: true });

const existing = fs.lstatSync(target, { throwIfNoEntry: false });
if (existing?.isSymbolicLink()) {
  console.log(`symlink already present: .claude/skills -> ${fs.readlinkSync(target)}`);
  process.exit(0);
}

if (!existing) {
  try {
    fs.symlinkSync(relTarget, target, "dir");
    console.log(`created symlink: .claude/skills -> ${relTarget}`);
    process.exit(0);
  } catch (err) {
    console.warn(`symlink unavailable (${err.code}); falling back to copy`);
  }
}

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(source, target, { recursive: true });
console.log("copied .agents/skills -> .claude/skills (fallback; re-run after editing skills)");
