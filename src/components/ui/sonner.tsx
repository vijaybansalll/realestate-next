"use client";

import { Toaster as Sonner, toast } from "sonner";
import { useTheme } from "@/components/theme/theme-provider";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group"
      richColors
      closeButton
      position="top-right"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-popover/95 group-[.toaster]:backdrop-blur-md group-[.toaster]:text-popover-foreground group-[.toaster]:border-border/85 group-[.toaster]:shadow-xl group-[.toaster]:rounded-xl font-sans",
          description: "group-[.toast]:text-muted-foreground text-xs",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground font-medium rounded-lg",
          cancelButton:
            "group-[.toast]:bg-secondary group-[.toast]:text-secondary-foreground rounded-lg",
          closeButton:
            "group-[.toast]:border-border group-[.toast]:bg-card group-[.toast]:text-muted-foreground rounded-lg",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
