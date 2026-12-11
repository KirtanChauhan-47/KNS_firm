import { Slot } from "@radix-ui/react-slot";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ComponentProps } from "react";

// Based on the shadcn/ui polymorphic button pattern.
export function Button({
  asChild,
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "primary" | "outline" | "light" | "dark-outline" | "quiet";
}) {
  const classes = twMerge(clsx("button", "button-" + variant, className));
  return asChild ? (
    <Slot className={classes} {...props} />
  ) : (
    <button className={classes} type={type} {...props} />
  );
}
