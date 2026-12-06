interface OptionGroupProps<T extends string> {
  legend: string;
  name: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}

/** Native radio group rendered as selectable cards. */
export function OptionGroup<T extends string>({ legend, name, options, labels, value, onChange }: OptionGroupProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-foreground/15 px-3 py-2.5 text-sm transition-colors hover:border-foreground/40 has-checked:border-foreground has-checked:bg-foreground/5 has-focus-visible:ring-2 has-focus-visible:ring-foreground/40"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="mt-0.5 accent-foreground"
            />
            <span>{labels[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
