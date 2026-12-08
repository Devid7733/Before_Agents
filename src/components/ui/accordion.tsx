"use client";

import * as React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

function Accordion({ ...props }: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root data-slot="accordion" {...props} />;
}

function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn(
        "rounded-2xl border border-card-line bg-background shadow-[0_1px_2px_rgb(16_36_84/0.05),0_18px_40px_-26px_var(--card-shadow)] transition-colors duration-150 hover:border-accent-line data-[state=open]:border-accent/45 motion-reduce:transition-none dark:shadow-[0_18px_40px_-24px_rgb(0_0_0/0.9)]",
        className,
      )}
      {...props}
    />
  );
}

function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header asChild>
      <h3>
        <AccordionPrimitive.Trigger
          data-slot="accordion-trigger"
          className={cn(
            "group flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-left transition-colors duration-150 hover:bg-accent-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/60 data-[state=open]:rounded-b-none motion-reduce:transition-none sm:px-5 sm:py-4",
            className,
          )}
          {...props}
        >
          <span className="text-[15px]/[22px] font-semibold text-foreground transition-colors duration-150 group-hover:text-accent motion-reduce:transition-none sm:text-base/6">
            {children}
          </span>
          <span
            aria-hidden="true"
            className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent transition-colors duration-150 group-hover:bg-accent group-hover:text-on-accent group-data-[state=open]:bg-accent group-data-[state=open]:text-on-accent motion-reduce:transition-none"
          >
            <ChevronDown className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
          </span>
        </AccordionPrimitive.Trigger>
      </h3>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down overflow-hidden text-[14.5px]/[22px] text-foreground/80 motion-reduce:animate-none sm:text-[15px]/[23px]"
      {...props}
    >
      <div className={cn("border-t border-card-line px-4 pt-3 pb-4 sm:px-5 sm:pb-4.5", className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
