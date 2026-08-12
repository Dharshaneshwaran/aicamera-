"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChartColumn,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  MoonStar,
  ScanEye,
  Settings2,
  SunMedium,
  TriangleAlert,
  Users,
  Video,
  Activity,
  Eye,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTheme } from "next-themes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { navItems } from "@/lib/safeguard-data";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "sonner";

const iconMap = {
  "layout-dashboard": LayoutDashboard,
  "scan-eye": ScanEye,
  "bell-ring": TriangleAlert,
  users: Users,
  "chart-column": ChartColumn,
  "settings-2": Settings2,
  activity: Activity,
  eye: Eye,
  "shield-check": ShieldCheck,
};

const notifications = [
  { title: "Camera 12 restored", detail: "North gate feed stabilized after packet loss." },
  { title: "Risk spike detected", detail: "Block C corridor breached the alert threshold." },
  { title: "New teacher note", detail: "Counselor requested a student follow-up review." },
];

function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      className="gap-1.5 rounded-lg px-2.5"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      {resolvedTheme === "dark" ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
      {resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
    </Button>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const segments = useMemo(() => pathname.split("/").filter(Boolean), [pathname]);
  const crumbs = segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const label = segment
      .replace(/-/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
    return { href, label };
  });

  return (
    <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
      <Link href="/dashboard" className="transition hover:text-foreground">
        Safeguard
      </Link>
      {crumbs.map((crumb, index) => (
        <span key={crumb.href} className="flex items-center gap-2">
          <ChevronRight className="h-3.5 w-3.5" />
          {index === crumbs.length - 1 ? (
            <span className="text-foreground">{crumb.label}</span>
          ) : (
            <Link href={crumb.href} className="transition hover:text-foreground">
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </div>
  );
}

function NotificationsPanel() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="relative rounded-lg px-2.5"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell className="h-4 w-4" />
        <span className="sr-only">Notifications</span>
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-teal-400" />
      </Button>
      {open ? (
        <Card className="absolute right-0 z-20 mt-2 w-72 overflow-hidden border-border bg-card">
          <div className="border-b border-white/8 px-3 py-2.5">
            <p className="text-sm font-semibold text-foreground">Notifications</p>
            <p className="text-[12px] text-muted-foreground">Recent safety events and updates</p>
          </div>
          <div className="space-y-2 p-3">
            {notifications.map((item) => (
              <button
                key={item.title}
                type="button"
                className="w-full rounded-lg border border-white/8 bg-white/4 p-2.5 text-left transition hover:border-teal-500/30 hover:bg-teal-500/5"
                onClick={() => setOpen(false)}
              >
                <p className="text-[13px] font-medium text-foreground">{item.title}</p>
                <p className="mt-1 text-[12px] text-muted-foreground">{item.detail}</p>
              </button>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, token } = useAuth();

  useEffect(() => {
    if (!token) {
      router.replace("/login");
    }
  }, [router, token]);

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-[12px] text-muted-foreground">
        Loading Safeguard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen max-w-[1800px]">
        <aside className="hidden w-[248px] shrink-0 border-r border-border bg-sidebar px-3 py-4 backdrop-blur xl:block">
          <div className="flex items-center gap-2 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500 ring-1 ring-blue-400/20">
              <Video className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[14px] font-semibold tracking-wide text-foreground">Safeguard</p>
              <p className="text-[12px] text-muted-foreground">Student safety monitoring</p>
            </div>
          </div>
          <nav className="mt-6 space-y-1">
            {navItems.map((item) => {
              const Icon = iconMap[item.icon as keyof typeof iconMap] ?? LayoutDashboard;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] transition",
                    active
                      ? "bg-blue-500/10 text-foreground ring-1 ring-blue-400/20"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <Card className="mt-6 border-white/10 bg-white/5 p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[13px] font-medium text-foreground">{user?.name}</p>
                <p className="text-[12px] text-muted-foreground">{user?.role}</p>
              </div>
              <Badge tone="info">Live</Badge>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="mt-3 w-full justify-start gap-2 rounded-lg"
              onClick={() => {
                logout();
                toast.success("Logged out successfully");
                router.push("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              Log out
            </Button>
          </Card>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border bg-sidebar px-4 py-3 md:px-5">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <Breadcrumbs />
                <h1 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
                  {pathname === "/dashboard"
                    ? "Overview"
                    : pathname === "/live-monitoring"
                      ? "Live Monitoring"
                      : pathname === "/observations"
                        ? "AI Observation Review"
                        : pathname === "/behavior-monitoring"
                        ? "Behavior Monitoring"
                        : pathname === "/eye-monitoring"
                          ? "Eye Monitoring"
                      : pathname === "/alerts"
                        ? "Alerts"
                        : pathname === "/students"
                          ? "Students"
                          : pathname === "/analytics"
                            ? "Analytics"
                            : pathname === "/settings"
                              ? "Settings"
                              : "Safeguard"}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="hidden rounded-lg border border-white/8 bg-secondary px-3 py-2 text-[12px] text-muted-foreground xl:flex xl:min-w-80">
                  Search cameras, students, or alerts...
                </div>
                <NotificationsPanel />
                <ThemeToggle />
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 md:p-5">
            <div className="mx-auto max-w-[1600px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}










