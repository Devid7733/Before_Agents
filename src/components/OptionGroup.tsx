import { useId, type ComponentType } from "react";

/** A decorative icon component; OptionGroup sets its size and colour. */
type OptionIcon = ComponentType<{ className?: string }>;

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
  /** Grid classes for the option cards, e.g. "sm:grid-cols-3". Cards stack when omitted. */
  columns?: string;
  value: T;
  onChange: (value: T) => void;
}

/** Native radio group rendered as selectable cards. */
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
  columns = "",
  value,
  onChange,
}: OptionGroupProps<T>) {
  const idBase = useId();

  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-[15px]/[22px] font-semibold">{legend}</legend>
      <div className={`grid gap-2.5 ${columns}`}>
        {options.map((option) => {
          const checked = value === option;
          const description = descriptions?.[option];
          const badge = badges?.[option];
          const BadgeIcon: OptionIcon | undefined = badge ? badgeIcons?.[option] : undefined;
          const Icon: OptionIcon | undefined = icons?.[option];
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
          return (
            <label
              key={option}
              // Hover: accent edge and faint tint. Selected (checked): solid accent edge, inset ring and a
              // stronger tint, and it wins over hover.
              className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-control-line bg-background px-4 py-3.5 text-base/6 transition-[border-color,background-color] duration-150 hover:border-accent-line hover:bg-accent-faint has-checked:border-accent has-checked:bg-accent-soft has-checked:shadow-[inset_0_0_0_1px_var(--accent)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground/60 motion-reduce:transition-none"
            >
              <input
                type="radio"
                name={name}
                value={option}
                checked={checked}
                onChange={() => onChange(option)}
                aria-labelledby={describedBy ? labelId : undefined}
                aria-describedby={describedBy || undefined}
                className="mt-[5px] size-3.5 shrink-0 accent-accent focus-visible:outline-none"
              />
              {Icon ? <Icon className="mt-0.5 size-5 shrink-0 text-foreground/75" /> : null}
              <span className="min-w-0 flex-1">
                {badge ? (
                  // The badge sits at the row's right end, or wraps under the label when both don't fit.
                  <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    {labelText}
                    <span
                      id={badgeId}
                      // An opaque pill with its own 1px edge, so it reads the same on a selected card. The
                      // text stays neutral whatever the tint. Every pill is 20px tall, with or without a mark.
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-px text-xs/4 font-medium whitespace-nowrap text-foreground/80 ${
                        badgeTones?.[option] ?? "border-badge-neutral-line bg-badge-neutral"
                      }`}
                    >
                      {BadgeIcon ? <BadgeIcon className="size-3 shrink-0" /> : null}
                      {badge}
                    </span>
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
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
