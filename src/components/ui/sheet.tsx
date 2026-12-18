"use client";

import * as React from "react";
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { motion, type HTMLMotionProps } from "motion/react";
import { MOTION_EASE, MOTION_SPRING } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      render={(backdropProps, state) => (
        <motion.div
          {...(backdropProps as HTMLMotionProps<"div">)}
          initial={{ opacity: 0 }}
          animate={{
            opacity: state.open && state.transitionStatus !== "ending" ? 1 : 0,
          }}
          transition={{ duration: 0.2, ease: MOTION_EASE }}
        />
      )}
      className={cn(
        "fixed inset-0 z-50 bg-black/45 transition-opacity duration-200 supports-backdrop-filter:backdrop-blur-[2px] dark:bg-black/65",
        className
      )}
      {...props}
    />
  );
}

function getSheetClosedOffset(side: "top" | "right" | "bottom" | "left") {
  switch (side) {
    case "right":
      return { x: 48, y: 0 };
    case "left":
      return { x: -48, y: 0 };
    case "top":
      return { x: 0, y: -48 };
    case "bottom":
      return { x: 0, y: 48 };
  }
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
}) {
  const closedOffset = getSheetClosedOffset(side);

  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-lenis-prevent
        data-side={side}
        render={(popupProps, state) => (
          <motion.div
            {...(popupProps as HTMLMotionProps<"div">)}
            layout
            initial={{ opacity: 0, ...closedOffset }}
            animate={
              state.open && state.transitionStatus !== "ending"
                ? { opacity: 1, x: 0, y: 0 }
                : { opacity: 0, ...closedOffset }
            }
            transition={MOTION_SPRING}
          />
        )}
        className={cn(
          "fixed z-50 flex flex-col gap-4 border-border/85 bg-popover/95 bg-clip-padding text-sm text-popover-foreground shadow-2xl backdrop-blur-md transition-opacity duration-200 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:rounded-t-2xl data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:rounded-b-2xl data-[side=top]:border-b data-[side=left]:sm:max-w-sm sm:data-[side=left]:rounded-r-2xl data-[side=right]:sm:max-w-sm sm:data-[side=right]:rounded-l-2xl",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="outline"
                className="absolute top-4 right-4 rounded-lg"
                size="icon-sm"
              />
            }
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 p-4", className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  );
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("font-heading font-medium text-foreground", className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
