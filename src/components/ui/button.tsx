import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[border-color,background-color,color,filter,translate] duration-150 motion-reduce:transition-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "rounded-control border border-accent bg-accent text-on-accent hover:brightness-110 active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60 disabled:border-disabled-bg disabled:bg-disabled-bg disabled:text-disabled-fg disabled:hover:brightness-100 disabled:active:brightness-100",
        pill:
          "rounded-full border border-accent bg-accent text-on-accent hover:brightness-110 active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60 disabled:border-disabled-bg disabled:bg-disabled-bg disabled:text-disabled-fg disabled:hover:brightness-100 disabled:active:brightness-100",
        outline:
          "rounded-control border border-control-line bg-background hover:border-accent-line hover:bg-accent-faint hover:text-accent active:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60",
        secondary:
          "rounded-control border border-control-line bg-background hover:border-accent-line hover:bg-accent-faint hover:text-accent active:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60",
        ghost:
          "rounded-md font-medium text-foreground/70 hover:bg-accent-faint hover:text-accent active:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60",
        hero:
          "rounded-control bg-hero-action text-on-hero-action shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14),0_10px_32px_-8px_color-mix(in_srgb,var(--hero-action)_60%,transparent)] transition-[filter,translate] hover:brightness-108 active:translate-y-px active:brightness-92 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-hero-ring",
        heroChip:
          "rounded-full border border-hero-line/25 bg-hero-chip font-medium text-hero-fg hover:border-grad-a hover:bg-grad-a/10 active:bg-grad-a/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-ring",
        heroGhost:
          "rounded-md font-medium text-hero-lede hover:bg-hero-hover hover:text-hero-fg active:bg-hero-press focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-ring",
        darkPrimary:
          "rounded-control border border-hero-action bg-hero-action text-on-hero-action hover:brightness-110 active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ed-ring",
        darkSecondary:
          "rounded-control border border-ed-line/25 bg-white/[0.03] text-ed-strong hover:border-ed-line/40 hover:bg-white/[0.08] active:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ed-ring",
        darkChip:
          "rounded-md border border-ed-line/22 bg-white/5 font-medium text-[#d6deea] hover:border-ed-line/40 hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ed-ring",
      },
      size: {
        default: "px-4 py-2.5 text-sm",
        xs: "h-6 px-2 text-xs",
        sm: "px-3 py-1.5 text-sm",
        md: "px-3.5 py-2 text-sm",
        lg: "px-5 py-3 text-[15px]/[22px]",
        hero: "px-5.5 py-3 text-[15px]/[22px]",
        pillMd: "px-4.5 py-2.5 text-sm",
        icon: "size-8.5 sm:size-9",
        raw: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
