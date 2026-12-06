import { useId } from "react";

interface OptionGroupProps<T extends string> {
  legend: string;
  name: string;
  options: readonly T[];
  /** Short label per option; it is the radio's accessible name. */
  labels: Record<T, string>;
  /** Optional smaller second line per option, linked to the radio with aria-describedby. */
  descriptions?: Partial<Record<T, string>>;
  /** Lay short options out side by side on phones (they stack from `sm` up). */
  rowOnMobile?: boolean;
  /** Lay options out in two columns from `sm` up (they stack on phones). Use on a group that spans the form. */
  twoColumnsFromSm?: boolean;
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
  rowOnMobile = false,
  twoColumnsFromSm = false,
  value,
  onChange,
}: OptionGroupProps<T>) {
  const idBase = useId();

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2.5 text-sm font-semibold">{legend}</legend>
      <div
        className={
          rowOnMobile
            ? "grid grid-cols-[repeat(auto-fit,minmax(6.75rem,1fr))] gap-2 sm:grid-cols-1"
            : twoColumnsFromSm
              ? // The column gap matches the setup form's, so the cards line up with the columns above.
                "grid gap-2 sm:grid-cols-2 sm:gap-x-10"
              : "grid gap-2"
        }
      >
        {options.map((option) => {
          const description = descriptions?.[option];
          const labelId = `${idBase}-${option}-label`;
          const descriptionId = `${idBase}-${option}-description`;
          return (
            <label
              key={option}
              className={`flex cursor-pointer items-start rounded-control border border-foreground/15 bg-background transition-[border-color,background-color] duration-150 hover:border-foreground/40 has-checked:border-accent has-checked:bg-accent-soft has-checked:shadow-[inset_0_0_0_1px_var(--accent)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground/60 motion-reduce:transition-none ${
                rowOnMobile
                  ? "gap-2 px-2.5 py-2.5 text-sm sm:gap-3 sm:px-3.5 sm:text-[15px]/[22px]"
                  : "gap-3 px-3.5 py-2.75 text-[15px]/[22px]"
              }`}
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
                className={`shrink-0 accent-accent focus-visible:outline-none ${rowOnMobile ? "mt-[3px] sm:mt-1" : "mt-1"}`}
              />
              <span className="min-w-0">
                <span id={description ? labelId : undefined} className="block">
                  {labels[option]}
                </span>
                {description ? (
                  <span id={descriptionId} className="block text-[13px]/[18px] text-foreground/70">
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
