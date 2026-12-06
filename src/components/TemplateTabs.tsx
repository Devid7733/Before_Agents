"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import type { TemplateItem } from "@/templates";
import { FilePreview } from "./FilePreview";

interface TemplateTabsProps {
  templates: readonly TemplateItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}

/** WAI-ARIA tabs (automatic activation) over the starter templates. */
export function TemplateTabs({ templates, selectedId, onSelect }: TemplateTabsProps) {
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = Math.max(
    0,
    templates.findIndex((t) => t.id === selectedId),
  );
  const selected = templates[selectedIndex];
  const panelId = `${baseId}-panel`;
  const tabId = (id: string) => `${baseId}-tab-${id}`;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = templates.length - 1;
    const keyTargets: Record<string, number> = {
      ArrowRight: selectedIndex === last ? 0 : selectedIndex + 1,
      ArrowLeft: selectedIndex === 0 ? last : selectedIndex - 1,
      Home: 0,
      End: last,
    };
    const next = keyTargets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onSelect(templates[next].id);
    tabRefs.current[next]?.focus();
  };

  if (!selected) return null;

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Starter templates" className="flex flex-wrap gap-1.5" onKeyDown={onKeyDown}>
        {templates.map((template, i) => {
          const isSelected = i === selectedIndex;
          return (
            <button
              key={template.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={tabId(template.id)}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelect(template.id)}
              className={`rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/50 ${
                isSelected
                  ? "border-foreground bg-foreground text-background"
                  : "border-foreground/15 text-foreground/80 hover:border-foreground/40 hover:text-foreground"
              }`}
            >
              {template.suggestedPath}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={panelId} aria-labelledby={tabId(selected.id)} className="lg:h-[70vh]">
        <FilePreview filename={selected.suggestedPath} content={selected.content} />
      </div>
    </div>
  );
}
