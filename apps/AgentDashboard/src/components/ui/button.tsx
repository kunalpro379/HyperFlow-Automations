import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        brand: "bg-white text-black shadow-none hover:bg-neutral-200 rounded-none border border-white",
        navigation: "justify-start text-muted-foreground hover:bg-neutral-900 hover:text-white shadow-none rounded-none font-medium",
        pill: "rounded-none border border-neutral-700 bg-black text-white hover:bg-neutral-900 shadow-none",
        default: "bg-white text-black shadow-none hover:bg-neutral-200 rounded-none border border-white",
        destructive: "bg-neutral-900 text-white shadow-none hover:bg-neutral-800 rounded-none border border-neutral-700",
        outline:
          "border border-neutral-700 bg-black text-white shadow-none hover:bg-neutral-900 hover:text-white rounded-none",
        secondary: "bg-neutral-900 text-white shadow-none hover:bg-neutral-800 rounded-none",
        ghost: "hover:bg-neutral-900 hover:text-white rounded-none",
        link: "text-white underline-offset-4 hover:underline rounded-none",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-none px-3 text-xs",
        lg: "h-10 rounded-none px-8",
        icon: "h-9 w-9 rounded-none",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
