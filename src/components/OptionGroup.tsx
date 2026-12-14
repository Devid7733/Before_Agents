"use client";

import { useId, type ComponentType } from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { CircleQuestionMark } from "lucide-react";
import { splitInlineCode } from "@/lib/inline-code";
import { focusRing } from "./styles";
import { Badge } from "./ui/badge";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";

/** A decorative icon component; OptionGroup sets its size and colour. */
type OptionIcon = ComponentType<{ className?: string }>;

export interface OptionHelp {
  overview: string;
  setup: string;
  note?: string;
}

interface OptionGroupProps<T extends string> {
  legend: string;
  name: string;
  options: readonly T[];
  /** Short label per option; it is the radio's accessible name. */
  labels: Record<T, string>;
  /** Optional smaller second line per option, linked to the radio with aria-describedby. */
  descriptions?: Partial<Record<T, string>>;
  /**
   * Optional short pill per option, beside the label (it wraps under the label on narrow cards). It is
   * part of the radio's description (aria-describedby, before any description), never its name.
   */
  badges?: Partial<Record<T, string>>;
  /** Optional decorative mark inside a badge, before its text (aria-hidden; it keeps its own colours). */
  badgeIcons?: Partial<Record<T, OptionIcon>>;
  /** Optional pill classes per badge (background and border colour); a neutral pill when omitted. */
  badgeTones?: Partial<Record<T, string>>;
  /** Optional decorative icon per option (aria-hidden; the radio keeps its label as its name). */
  icons?: Partial<Record<T, OptionIcon>>;
  /** Optional inline help disclosure per option, toggled by a `?` button outside the radio `<label>`. */
  helps?: Partial<Record<T, OptionHelp>>;
  /** Grid classes for the option cards, e.g. "sm:grid-cols-3". Cards stack when omitted. */
  columns?: string;
  value: T;
  onChange: (value: T) => void;
}

const inlineCode = "font-mono text-[0.92em] text-foreground";

function renderInlineText(text: string) {
  return splitInlineCode(text).map((segment, i) =>
    segment.code ? (
      <code key={i} className={inlineCode}>
        {segment.text}
      </code>
    ) : (
      segment.text
    ),
  );
}

const cardSurface =
  "rounded-xl border border-control-line bg-background text-base/6 transition-[border-color,background-color,box-shadow] duration-150 hover:border-accent-line hover:bg-accent-faint has-[[data-state=checked]]:border-accent has-[[data-state=checked]]:bg-accent-soft has-[[data-state=checked]]:shadow-[inset_0_0_0_1px_var(--accent)] has-[[data-slot=radio-group-item]:focus-visible]:outline-2 has-[[data-slot=radio-group-item]:focus-visible]:outline-offset-2 has-[[data-slot=radio-group-item]:focus-visible]:outline-foreground/60 motion-reduce:transition-none";

/** Radix-backed shadcn RadioGroup rendered as selectable cards. */
export function OptionGroup<T extends string>({
  legend,
  name,
  options,
  labels,
  descriptions,
  badges,
  badgeIcons,
  badgeTones,
  icons,
  helps,
  columns = "",
  value,
  onChange,
}: OptionGroupProps<T>) {
  const idBase = useId();
  const legendId = `${idBase}-legend`;

  return (
    <fieldset className="min-w-0">
      <legend id={legendId} className="mb-3 text-[15px]/[22px] font-semibold">
        {legend}
      </legend>
      <RadioGroup
        name={name}
        aria-labelledby={legendId}
        value={value}
        onValueChange={(next) => onChange(next as T)}
        className={columns}
      >
        {options.map((option) => {
          const itemId = `${idBase}-${option}-radio`;
          const description = descriptions?.[option];
          const badge = badges?.[option];
          const BadgeIcon: OptionIcon | undefined = badge ? badgeIcons?.[option] : undefined;
          const Icon: OptionIcon | undefined = icons?.[option];
          const badgeTone = badgeTones?.[option];
          const help = helps?.[option];
          const labelId = `${idBase}-${option}-label`;
          const badgeId = `${idBase}-${option}-badge`;
          const descriptionId = `${idBase}-${option}-description`;
          // Badge and description live inside the label, so the radio is named by the short label only
          // and described by the badge, then the description.
          const describedBy = [badge ? badgeId : null, description ? descriptionId : null].filter(Boolean).join(" ");
          const labelText = (
            <span id={describedBy ? labelId : undefined} className={badge ? "font-medium" : "block font-medium"}>
              {labels[option]}
            </span>
          );
          const radioBody = (
            <>
              <RadioGroupItem
                id={itemId}
                value={option}
                aria-labelledby={describedBy ? labelId : undefined}
                aria-describedby={describedBy || undefined}
                className="mt-[4px]"
              />
              {Icon ? <Icon className="mt-0.5 size-5 shrink-0 text-foreground/75" /> : null}
              <span className="min-w-0 flex-1">
                {badge ? (
                  // The badge sits at the row's right end, or wraps under the label when both don't fit.
                  <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    {labelText}
                    <Badge id={badgeId} variant={badgeTone ? "raw" : "neutral"} className={badgeTone}>
                      {BadgeIcon ? <BadgeIcon className="size-3 shrink-0" /> : null}
                      {badge}
                    </Badge>
                  </span>
                ) : (
                  labelText
                )}
                {description ? (
                  <span id={descriptionId} className="mt-0.5 block text-[13.5px]/5 text-foreground/70">
                    {description}
                  </span>
                ) : null}
              </span>
            </>
          );

          if (!help) {
            return (
              <label key={option} htmlFor={itemId} className={`flex cursor-pointer items-start gap-2.5 px-4 py-3.5 ${cardSurface}`}>
                {radioBody}
              </label>
            );
          }

          return (
            <AccordionPrimitive.Root key={option} type="single" collapsible asChild>
              <AccordionPrimitive.Item value={option} className={`group flex flex-col ${cardSurface}`}>
                <div className="flex items-start gap-2 pr-3">
                  <label htmlFor={itemId} className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 py-3.5 pl-4">
                    {radioBody}
                  </label>
                  <AccordionPrimitive.Trigger
                    type="button"
                    aria-label={`About ${labels[option]}`}
                    className={`mt-3.5 grid size-6.5 shrink-0 cursor-pointer place-items-center rounded-full border border-control-line bg-background text-foreground/70 transition-[border-color,background-color,color] duration-150 hover:border-accent-line hover:bg-accent-soft hover:text-accent data-[state=open]:border-accent data-[state=open]:bg-accent-soft data-[state=open]:text-accent motion-reduce:transition-none ${focusRing}`}
                  >
                    <CircleQuestionMark aria-hidden="true" className="size-3.5" strokeWidth={2} />
                  </AccordionPrimitive.Trigger>
                </div>
                <AccordionPrimitive.Content className="data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down overflow-hidden motion-reduce:animate-none">
                  <div className="px-3.5 pb-3.5">
                    <div className="flex flex-col gap-1.5 rounded-lg border border-card-line bg-workspace-aside px-3 py-2.5 text-[13px]/[19px] text-foreground/85 group-has-[[data-state=checked]]:bg-background/85 dark:group-has-[[data-state=checked]]:bg-background/45">
                      <p>{renderInlineText(help.overview)}</p>
                      <p>
                        <span className="font-semibold text-foreground">Setup: </span>
                        {renderInlineText(help.setup)}
                      </p>
                      {help.note ? <p className="text-[12.5px]/[18px] text-foreground/70">{renderInlineText(help.note)}</p> : null}
                    </div>
                  </div>
                </AccordionPrimitive.Content>
              </AccordionPrimitive.Item>
            </AccordionPrimitive.Root>
          );
        })}
      </RadioGroup>
    </fieldset>
  );
}
