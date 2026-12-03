import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function CustomSidebarTrigger() {
  return (
    <Tooltip>
      <TooltipTrigger
        delay={1000}
        render={
          <SidebarTrigger className="size-9 rounded-[4px] border border-border bg-card text-foreground transition-colors hover:bg-secondary sm:size-8" />
        }
      />
      <TooltipContent className="px-2 py-1" side="right">
        Toggle Sidebar{" "}
        <KbdGroup>
          <Kbd>⌘</Kbd>
          <Kbd>b</Kbd>
        </KbdGroup>
      </TooltipContent>
    </Tooltip>
  );
}
