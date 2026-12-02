import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-medium uppercase tracking-[0.14em] transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tertiary focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
  {
    variants: {
      variant: {
        default: "bg-primary text-surface hover:bg-tertiary hover:text-white",
        gold: "bg-tertiary text-white hover:bg-tertiary-hover",
        ghost:
          "border border-outline-variant bg-transparent text-primary hover:border-primary hover:bg-surface-container",
        outline:
          "border border-primary bg-transparent text-primary hover:bg-primary hover:text-surface",
        subtle: "bg-surface-container text-primary hover:bg-surface-container-high",
        danger: "bg-red-700 text-white hover:bg-red-800",
        link: "rounded-none p-0 text-tertiary underline-offset-4 hover:underline",
      },
      size: {
        sm: "px-4 py-2 text-[0.66rem]",
        md: "px-5 py-2.5 text-[0.7rem]",
        lg: "px-7 py-3.5 text-[0.74rem]",
        icon: "size-10 p-0",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    href?: string;
    children: ReactNode;
  };

export function Button({ href, className, variant, size, children, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
