"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default";
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full border border-(--switch-off-border) bg-(--switch-off-bg) shadow-inner transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 data-[size=default]:h-5.5 data-[size=default]:w-9.5 data-[size=sm]:h-4 data-[size=sm]:w-7 data-checked:border-(--switch-on-border) data-checked:bg-(--switch-on-bg) data-checked:shadow-xs data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block rounded-full bg-(--switch-off-thumb) shadow-[0_1px_3px_rgba(0,0,0,0.3)] ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=default]/switch:translate-x-0.75 group-data-[size=sm]/switch:size-3 group-data-[size=sm]/switch:translate-x-0.5 data-checked:bg-(--switch-on-thumb) group-data-[size=default]/switch:data-checked:translate-x-4.25 group-data-[size=sm]/switch:data-checked:translate-x-3"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
