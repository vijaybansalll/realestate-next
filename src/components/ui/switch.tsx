"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "@/lib/utils"

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full border border-[var(--switch-off-border)] bg-[var(--switch-off-bg)] shadow-inner transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 data-[size=default]:h-[22px] data-[size=default]:w-[38px] data-[size=sm]:h-[16px] data-[size=sm]:w-[28px] data-checked:border-[var(--switch-on-border)] data-checked:bg-[var(--switch-on-bg)] data-checked:shadow-xs data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block rounded-full bg-[var(--switch-off-thumb)] ring-0 shadow-[0_1px_3px_rgba(0,0,0,0.3)] transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:translate-x-[3px] group-data-[size=sm]/switch:translate-x-0.5 data-checked:bg-[var(--switch-on-thumb)] group-data-[size=default]/switch:data-checked:translate-x-[17px] group-data-[size=sm]/switch:data-checked:translate-x-[12px]"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
