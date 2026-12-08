import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full border px-2 py-px text-xs/4 font-medium whitespace-nowrap text-foreground/80",
  {
    variants: {
      variant: {
        neutral: "border-badge-neutral-line bg-badge-neutral",
        accent: "border-badge-accent-line bg-badge-accent",
        claude: "border-badge-claude-line bg-badge-claude",
        google: "border-badge-google-line bg-badge-google",
        raw: "",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

function Badge({
  className,
  variant = "neutral",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "span";

  return <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
