"use client";

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible";
import { motion, type HTMLMotionProps } from "motion/react";
import { MOTION_EASE, MOTION_SPRING } from "@/components/motion/reveal";

function Collapsible({ ...props }: CollapsiblePrimitive.Root.Props) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />;
}

function CollapsibleTrigger({ ...props }: CollapsiblePrimitive.Trigger.Props) {
  return (
    <CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" {...props} />
  );
}

function CollapsibleContent({ ...props }: CollapsiblePrimitive.Panel.Props) {
  return (
    <CollapsiblePrimitive.Panel
      data-slot="collapsible-content"
      render={(panelProps, state) => (
        <motion.div
          {...(panelProps as HTMLMotionProps<"div">)}
          layout
          initial={false}
          animate={
            state.open && state.transitionStatus !== "ending"
              ? { opacity: 1, height: "auto" }
              : { opacity: 0, height: 0 }
          }
          transition={{
            height: { duration: 0.24, ease: MOTION_EASE },
            opacity: { duration: 0.18, ease: MOTION_EASE },
            layout: MOTION_SPRING,
          }}
          style={{ ...panelProps.style, overflow: "hidden" }}
        />
      )}
      {...props}
    />
  );
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
