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
          const description = descriptions?.[option];
          const Icon: OptionIcon | undefined = icons?.[option];
          const labelId = `${idBase}-${option}-label`;
          const descriptionId = `${idBase}-${option}-description`;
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
                checked={value === option}
                onChange={() => onChange(option)}
                // A description lives inside the label, so name the radio by the short label only.
                aria-labelledby={description ? labelId : undefined}
                aria-describedby={description ? descriptionId : undefined}
                className="mt-[5px] size-3.5 shrink-0 accent-accent focus-visible:outline-none"
              />
              {Icon ? <Icon className="mt-0.5 size-5 shrink-0 text-foreground/75" /> : null}
              <span className="min-w-0">
                <span id={description ? labelId : undefined} className="block font-medium">
                  {labels[option]}
                </span>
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
