import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-28 w-full resize-y rounded-xl border border-control-line bg-background px-3.5 py-2.5 text-[15px]/[22px] transition-colors duration-150 placeholder:text-foreground/65 hover:border-accent-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger-line aria-invalid:hover:border-danger-line motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
