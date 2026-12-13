import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-transparent font-semibold no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-ink hover:bg-accent-strong",
        outline: "border-line-strong bg-surface text-ink hover:border-ink",
        ghost: "text-ink hover:bg-surface-2",
        danger: "border-danger bg-surface text-danger hover:bg-danger-soft",
        link: "h-auto! px-0! text-accent-text underline underline-offset-4",
      },
      size: { sm: "h-9 px-3 text-[14px]", md: "h-11 px-4 text-[15px]", lg: "h-12 px-5 text-[16px]", icon: "size-10" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({ className, variant, size, asChild, ...p }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const C = asChild ? Slot.Root : "button";
  return <C className={cn(buttonVariants({ variant, size }), className)} {...(asChild ? {} : { type: p.type ?? "button" })} {...p} />;
}
