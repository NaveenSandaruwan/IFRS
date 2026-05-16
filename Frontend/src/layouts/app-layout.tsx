import { Menu, X } from "lucide-react"
import { useState } from "react"
import { useLocation, Outlet } from "react-router-dom"

import { AppSidebar } from "@/components/navigation/app-sidebar"
import { Button } from "@/components/ui/button"

export function AppLayout() {
  const location = useLocation()
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <div className="hidden md:block">
        <AppSidebar
          currentPath={location.pathname}
          collapsed={desktopSidebarCollapsed}
          showCollapseToggle
          onCollapseToggle={() => setDesktopSidebarCollapsed((prev) => !prev)}
        />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            className="flex-1 bg-black/40"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
          />
          <div className="relative">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="absolute top-3 right-3 z-10 rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              aria-label="Close sidebar"
            >
              <X className="size-4" />
            </button>
            <AppSidebar
              currentPath={location.pathname}
              collapsed={false}
              onNavigate={() => setMobileSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center border-b bg-background/90 px-4 backdrop-blur">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileSidebarOpen(true)}
            className="md:hidden"
            aria-label="Open sidebar"
          >
            <Menu className="size-4" />
          </Button>
        </header>
        <div className="flex-1 p-4 md:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
