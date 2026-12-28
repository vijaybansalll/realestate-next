"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { NavGroup } from "./nav-group";
import { navGroups } from "./app-shared";
import { ExternalLink, LogOut } from "lucide-react";
import { logoutAction } from "@/app/(auth)/login/actions";

interface AppSidebarProps {
  pathname?: string;
}

export function AppSidebar({ pathname }: AppSidebarProps) {
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      if (isMobile) {
        setOpenMobile(false);
      }
      await logoutAction();
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Logout failed", err);
      setIsLoggingOut(false);
    }
  };

  return (
    <Sidebar collapsible="icon" variant="floating">
      <SidebarHeader className="h-16 justify-center border-b border-sidebar-border/70">
        <SidebarMenuButton
          render={
            <Link
              href="/admin"
              onClick={handleLinkClick}
              className="flex items-center gap-2"
            />
          }
        >
          <Logo className="text-[1.3rem] text-sidebar-foreground" />
        </SidebarMenuButton>
        <p className="px-2 text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase group-data-[collapsible=icon]:hidden">
          Admin Console
        </p>
      </SidebarHeader>

      <SidebarContent className="gap-2 py-2">
        {navGroups.map((group) => (
          <NavGroup key={group.label} pathname={pathname} {...group} />
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/70 pt-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={
                <Link
                  href="/"
                  target="_blank"
                  onClick={handleLinkClick}
                  className="text-muted-foreground hover:text-foreground"
                />
              }
            >
              <ExternalLink className="size-4" />
              <span>View Website</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="size-4" />
              <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
