interface TreeNode {
  name: string;
  isDir: boolean;
  children: TreeNode[];
}

/**
 * Renders paths as a text directory tree (├── / └──), keeping first-seen order.
 * - A trailing `/` marks a directory: `src/`
 * - ` -> ` marks a symlink leaf: `.claude/skills -> ../.agents/skills`
 */
export function renderTree(rootLabel: string, paths: readonly string[]): string {
  const root: TreeNode = { name: rootLabel, isDir: true, children: [] };

  for (const raw of paths) {
    const [pathPart, linkTarget] = raw.split(" -> ");
    const isDir = pathPart.endsWith("/");
    const segments = pathPart.split("/").filter(Boolean);
    let node = root;
    segments.forEach((segment, i) => {
      const isLast = i === segments.length - 1;
      const name = isLast && linkTarget ? `${segment} -> ${linkTarget}` : segment;
      let child = node.children.find((c) => c.name === name);
      if (!child) {
        child = { name, isDir: !isLast || (isDir && !linkTarget), children: [] };
        node.children.push(child);
      }
      node = child;
    });
  }

  const lines = [rootLabel.endsWith("/") ? rootLabel : `${rootLabel}/`];
  const walk = (node: TreeNode, prefix: string) => {
    node.children.forEach((child, i) => {
      const isLast = i === node.children.length - 1;
      lines.push(`${prefix}${isLast ? "└── " : "├── "}${child.name}${child.isDir ? "/" : ""}`);
      walk(child, `${prefix}${isLast ? "    " : "│   "}`);
    });
  };
  walk(root, "");
  return lines.join("\n");
}
