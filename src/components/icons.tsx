import { iconProps } from "./styles";

/** Arrow for "Start setup" pills (How it works, footer). Decorative. */
export function ArrowRight() {
  return (
    <svg {...iconProps}>
      <path d="M5 12h14m0 0-6-6m6 6-6 6" />
    </svg>
  );
}
