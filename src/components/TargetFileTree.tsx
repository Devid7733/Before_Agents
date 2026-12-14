import { GATEKEEPER_TARGET_FILES } from "@/lib/gatekeeper-prompt";
import { groupTargetFiles, type TargetFileEntry } from "@/lib/target-files";

const FILE_GROUPS = groupTargetFiles(GATEKEEPER_TARGET_FILES);
const ROW = "px-3 py-[3px] @sm:px-3.5";

/** The target files as a nested list: root files first, then each folder with its files indented. */
export function TargetFileTree({
  nestedClassName = "",
}: {
  /** Extra classes for each folder's file list, e.g. a grid to save height. */
  nestedClassName?: string;
}) {
  return (
    <ul className="py-2 text-[12px]/4.5 @sm:text-[13px]/5">
      {FILE_GROUPS.map((group) =>
        group.folder === null ? (
          group.files.map((file) => <FileRow key={file.path} file={file} />)
        ) : (
          <li key={group.folder}>
            <div className={ROW}>
              <code className="whitespace-nowrap text-foreground/70">{group.folder}</code>
            </div>
            <ul className={nestedClassName}>
              {group.files.map((file) => (
                <FileRow key={file.path} file={file} nested />
              ))}
            </ul>
          </li>
        ),
      )}
    </ul>
  );
}

function FileRow({ file, nested = false }: { file: TargetFileEntry; nested?: boolean }) {
  return (
    <li className={`${ROW} min-w-0`}>
      <code className={`block truncate ${nested ? "pl-3 @sm:pl-4" : ""}`}>{file.name}</code>
    </li>
  );
}
