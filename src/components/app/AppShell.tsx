"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as Tooltip from "@radix-ui/react-tooltip";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  Bell,
  Bot,
  Building2,
  CalendarRange,
  Car,
  Check,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  ClipboardList,
  Command,
  EyeOff,
  FileSpreadsheet,
  History,
  IdCard,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Moon,
  Radio,
  ReceiptText,
  ScanLine,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sun,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { TideMark } from "@/components/motion/TideLine";
import { usePreferences } from "@/lib/i18n";
import { useToast } from "@/components/motion/Toast";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

interface AppShellProps {
  children: ReactNode;
  alertCount: number;
  onSite: number;
  scheduled: number;
  fairnessIndex: number;
  pendingApprovals: number;
  userName?: string;
  userRole?: string;
}

const BRANCHES = [
  { name: "AVEN · Baybayin Cove Resort", seats: 40, place: "Sitio Dalampasigan, Brgy. Look" },
  { name: "AVEN · Look Cove Annex", seats: 14, place: "Brgy. Look Pier" },
  { name: "AVEN · Sitio Lawis Eco-Villas", seats: 11, place: "Sitio Lawis" },
];

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Core Attendance",
    items: [
      { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/app/attendance", label: "Attendance", icon: ClipboardList },
      { href: "/app/schedule", label: "Schedule", icon: CalendarRange },
      { href: "/app/assignments", label: "Assignments", icon: ClipboardCheck },
      { href: "/app/monitoring", label: "Live Monitoring", icon: Map },
      { href: "/app/gates", label: "Gate Scanner", icon: ScanLine },
    ],
  },
  {
    label: "People & Community",
    items: [
      { href: "/app/employees", label: "Employees (201)", icon: Users },
      { href: "/app/registrations", label: "Registrations", icon: IdCard },
      { href: "/app/performance", label: "Performance", icon: Award },
      { href: "/app/planning", label: "Workforce Planning", icon: BarChart3 },
      { href: "/app/recruitment", label: "Recruitment", icon: UserPlus },
      { href: "/app/portal", label: "Employee Portal", icon: UserCheck },
    ],
  },
  {
    label: "Tools & Records",
    items: [
      { href: "/app/access-logs", label: "Access Logs", icon: History },
      { href: "/app/vehicles", label: "Vehicle Passes", icon: Car },
      { href: "/app/users", label: "User Accounts", icon: UserCog },
      { href: "/app/reports", label: "CSV / PDF Reports", icon: FileSpreadsheet },
      { href: "/app/inbox", label: "Inbox & Chat", icon: Radio },
      { href: "/app/assistant", label: "IS SYSTEM Assistant", icon: Bot },
      { href: "/app/supervisor", label: "Approvals", icon: ShieldCheck },
      { href: "/app/billing", label: "Billing", icon: ReceiptText },
      { href: "/app/privacy", label: "Privacy Center", icon: Shield },
      { href: "/app/settings", label: "Settings", icon: Settings },
    ],
  },
];

const ALL_ITEMS = GROUPS.flatMap((g) => g.items);

export default function AppShell({
  children,
  alertCount,
  onSite,
  scheduled,
  fairnessIndex,
  pendingApprovals,
  userName = "AVEN Ops",
  userRole = "admin",
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { locale, toggleLocale, theme, toggleTheme, maskMode, toggleMaskMode } = usePreferences();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [branch, setBranch] = useState(BRANCHES[0]);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const currentItem = ALL_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const pageTitle = currentItem?.label ?? "AVEN Operations";

  const cmdMatches = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const list = [
      ...ALL_ITEMS,
      { href: "/m", label: "Mobile Worker Clock-In (/m)", icon: Smartphone },
      { href: "/", label: "Public Landing Page", icon: Building2 },
    ];
    if (!q) return list.slice(0, 8);
    return list.filter((i) => i.label.toLowerCase().includes(q));
  }, [cmdQuery]);

  const navList = (compact: boolean) => (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-2.5 py-3 no-scrollbar" aria-label="AVEN Workspace">
      {GROUPS.map((group) => (
        <div key={group.label}>
          {!compact ? (
            <p className="px-3 pb-1.5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-[var(--fg-muted)]">
              {group.label}
            </p>
          ) : (
            <div className="mx-auto mb-2 h-px w-7 bg-[var(--hairline-strong)]" aria-hidden />
          )}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active =
                pathname === item.href ||
                (item.href === "/app/dashboard" && pathname === "/app/admin") ||
                (item.href === "/app/schedule" && pathname === "/app/shifts") ||
                (item.href === "/app/monitoring" && pathname === "/app/map") ||
                (item.href === "/app/employees" &&
                  (pathname === "/app/directory" || pathname.startsWith("/app/employees/")));

              const badge =
                item.href === "/app/supervisor"
                  ? pendingApprovals
                  : item.href === "/app/inbox"
                    ? alertCount
                    : 0;

              const link = (
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-[13px] font-medium transition-colors duration-120",
                    active
                      ? "bg-[#0B2A3A] text-[#F8F5EE]"
                      : "text-[var(--fg)] hover:bg-[var(--surface-muted)]/60",
                    compact && "justify-center px-0",
                  )}
                >
                  <item.icon
                    className={cn(
                      "size-[16px] shrink-0",
                      active ? "text-[#7FC8B5]" : "text-[var(--fg-muted)] group-hover:text-[var(--fg-heading)]",
                    )}
                    strokeWidth={1.65}
                    aria-hidden
                  />
                  {!compact ? <span className="truncate">{item.label}</span> : null}
                  {active && !compact ? (
                    <TideMark className="ml-auto w-6 shrink-0" color="#FF6B4A" />
                  ) : null}
                  {badge > 0 && !active && !compact ? (
                    <span className="ml-auto rounded-[2px] bg-[#FF6B4A]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C73E20]">
                      {badge}
                    </span>
                  ) : null}
                </Link>
              );

              if (!compact) return <li key={item.href}>{link}</li>;
              return (
                <li key={item.href}>
                  <Tooltip.Root delayDuration={120}>
                    <Tooltip.Trigger asChild>{link}</Tooltip.Trigger>
                    <Tooltip.Portal>
                      <Tooltip.Content
                        side="right"
                        sideOffset={8}
                        className="z-[120] rounded-[6px] bg-[#0B2A3A] px-2.5 py-1.5 font-mono text-[11px] text-[#F8F5EE] shadow-tide"
                      >
                        {item.label}
                      </Tooltip.Content>
                    </Tooltip.Portal>
                  </Tooltip.Root>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <Tooltip.Provider>
      <div className="min-h-screen surface-sand">
        {/* Desktop Sidebar */}
        <motion.aside
          animate={{ width: collapsed ? 72 : 258 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-y-0 left-0 z-50 hidden flex-col border-r border-[var(--hairline)] bg-[var(--surface)] lg:flex"
        >
          <div className={cn("flex items-center gap-2.5 px-4 pt-5 pb-3", collapsed && "justify-center px-0")}>
            <Link href="/" className="flex items-baseline gap-2">
              <span className="font-display text-[21px] font-bold tracking-[-0.04em] text-[var(--fg-heading)]">
                {collapsed ? "A." : "AVEN"}
              </span>
              {!collapsed ? (
                <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#1F7A8C]">
                  IS SYSTEM
                </span>
              ) : null}
            </Link>
          </div>

          {/* Resort Switcher */}
          <div className="px-2.5">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center gap-2 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/65 px-2.5 py-2 text-left transition-colors duration-120 hover:border-[#1F7A8C]",
                    collapsed && "justify-center px-0",
                  )}
                  aria-label="Switch AVEN resort property"
                >
                  <Building2 className="size-4 shrink-0 text-[#1F7A8C]" strokeWidth={1.6} aria-hidden />
                  {!collapsed ? (
                    <>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-semibold text-[var(--fg-heading)]">
                          {branch.name}
                        </span>
                        <span className="block truncate font-mono text-[9.5px] text-[var(--fg-muted)]">
                          {branch.seats} staff · {branch.place}
                        </span>
                      </span>
                      <ChevronDown className="size-3.5 shrink-0 text-[var(--fg-muted)]" aria-hidden />
                    </>
                  ) : null}
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  side="right"
                  align="start"
                  sideOffset={8}
                  className="surface-paper z-[120] w-[276px] rounded-[12px] p-1.5 shadow-tide-lg"
                >
                  <DropdownMenu.Label className="px-2.5 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                    AVEN Coastal Properties
                  </DropdownMenu.Label>
                  {BRANCHES.map((b) => (
                    <DropdownMenu.Item
                      key={b.name}
                      onSelect={() => {
                        setBranch(b);
                        toast.push({
                          title: "Workspace switched",
                          description: `Viewing ${b.name} (${b.place}).`,
                          tone: "info",
                        });
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-2 text-[12.5px] outline-none hover:bg-[#0B2A3A]/6"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-[var(--fg-heading)]">
                          {b.name}
                        </span>
                        <span className="block font-mono text-[10px] text-[var(--fg-muted)]">
                          {b.seats} staff · {b.place}
                        </span>
                      </span>
                      {branch.name === b.name ? (
                        <Check className="size-3.5 text-[#1F7A8C]" aria-hidden />
                      ) : null}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>

          {navList(collapsed)}

          <div className={cn("border-t border-[var(--hairline)] p-3", collapsed && "px-2")}>
            {!collapsed ? (
              <div className="mb-2.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/70 px-3 py-2">
                <p className="truncate text-[12px] font-semibold text-[var(--fg-heading)]">
                  {userName}
                </p>
                <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
                  {userRole} session
                </p>
              </div>
            ) : null}
            {!collapsed ? (
              <div className="mb-2.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--bg)]/70 px-3 py-2">
                <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.14em]">
                  <span className="text-[var(--fg-muted)]">Fairness Index</span>
                  <strong className="text-[var(--fg-heading)]">{fairnessIndex}/100</strong>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-[2px] bg-[var(--surface-muted)]">
                  <div
                    className="h-full bg-[#1F7A8C]"
                    style={{ width: `${Math.min(100, fairnessIndex)}%` }}
                  />
                </div>
              </div>
            ) : null}

            <Link
              href="/m"
              className={cn(
                "mb-1.5 flex items-center gap-2 rounded-[8px] bg-[#FF6B4A] px-3 py-2 text-[12px] font-bold text-[#0B2A3A] transition-opacity hover:opacity-90",
                collapsed && "justify-center px-0",
              )}
            >
              <Smartphone className="size-4 shrink-0" strokeWidth={1.8} aria-hidden />
              {!collapsed ? "Mobile PWA (/m)" : null}
            </Link>

            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className={cn(
                "flex w-full items-center gap-2 rounded-[8px] px-3 py-1.5 text-[11.5px] font-medium text-[var(--fg-muted)] hover:bg-[var(--surface-muted)]/60",
                collapsed && "justify-center px-0",
              )}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <ChevronsRight className="size-4" />
              ) : (
                <>
                  <ChevronsLeft className="size-4" />
                  Collapse rail
                </>
              )}
            </button>

            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/login");
                router.refresh();
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-[8px] px-3 py-1.5 text-[11.5px] font-medium text-[#C73E20] hover:bg-[#C73E20]/8",
                collapsed && "justify-center px-0",
              )}
              aria-label="Sign out"
            >
              <LogOut className="size-4" strokeWidth={1.6} aria-hidden />
              {!collapsed ? "Sign out" : null}
            </button>
          </div>
        </motion.aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen ? (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 z-[60] bg-[#0B2A3A]/60 backdrop-blur-xs lg:hidden"
              />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="fixed inset-y-0 left-0 z-[70] flex w-[276px] flex-col border-r border-[var(--hairline)] bg-[var(--surface)] lg:hidden"
              >
                <div className="flex items-center justify-between px-4 py-4">
                  <span className="font-display text-[19px] font-bold text-[var(--fg-heading)]">
                    IS SYSTEM
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[4px] border border-[var(--hairline)] p-1.5"
                    aria-label="Close menu"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                {navList(false)}
              </motion.aside>
            </>
          ) : null}
        </AnimatePresence>

        {/* Main Column */}
        <div
          className={cn(
            "transition-[padding] duration-240 ease-tide-out",
            collapsed ? "lg:pl-[72px]" : "lg:pl-[258px]",
          )}
        >
          <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-[var(--surface)]/92 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-[1480px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="grid size-9 place-items-center rounded-[6px] border border-[var(--hairline-strong)] lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-4" strokeWidth={1.6} />
              </button>

              <div className="min-w-0 flex-1">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                  AVEN / {branch.place} / {pageTitle}
                </p>
                <h1 className="truncate font-display text-[19px] font-semibold tracking-tight text-[var(--fg-heading)]">
                  {pageTitle}
                </h1>
              </div>

              {/* Cmd/Ctrl+K Command Palette trigger */}
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden h-9 items-center gap-2 rounded-[6px] border border-[var(--hairline-strong)] bg-[var(--bg)]/60 px-3 font-mono text-[11px] text-[var(--fg-muted)] transition-colors hover:border-[#1F7A8C] sm:inline-flex"
              >
                <Search className="size-3.5" strokeWidth={1.6} aria-hidden />
                <span>Jump to…</span>
                <kbd className="rounded-[2px] border border-[var(--hairline-strong)] px-1 text-[9.5px]">
                  ⌘K
                </kbd>
              </button>

              <span className="hidden items-center gap-1.5 rounded-[2px] border border-[#2A7A68]/35 bg-[#7FC8B5]/20 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#14473A] dark:text-[#B2E2D5] xl:inline-flex">
                <span className="size-1.5 rounded-full bg-[#2A7A68]" aria-hidden />
                {onSite}/{scheduled} on duty
              </span>

              <button
                type="button"
                onClick={toggleLocale}
                className="hidden h-9 items-center rounded-[4px] border border-[var(--hairline-strong)] px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg)] sm:inline-flex"
                aria-label="Toggle EN/FIL language"
              >
                {locale.toUpperCase()}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="grid size-9 place-items-center rounded-[4px] border border-[var(--hairline-strong)] text-[var(--fg)]"
                aria-label="Toggle light and dark theme"
              >
                {theme === "light" ? <Moon className="size-4" strokeWidth={1.6} /> : <Sun className="size-4" strokeWidth={1.6} />}
              </button>

              <button
                type="button"
                onClick={toggleMaskMode}
                className={cn(
                  "grid size-9 place-items-center rounded-[4px] border text-[var(--fg)] transition-colors",
                  maskMode
                    ? "border-[#FF6B4A] bg-[#FF6B4A]/12 text-[#C73E20]"
                    : "border-[var(--hairline-strong)] hover:border-[#FF6B4A]",
                )}
                aria-label={maskMode ? "Mask Mode on — blur sensitive data" : "Mask Mode off"}
                aria-pressed={maskMode}
                title="Presentation Mask Mode (RA 10173)"
              >
                <EyeOff className="size-4" strokeWidth={1.6} aria-hidden />
              </button>

              <Link
                href="/app/inbox"
                className="relative grid size-9 place-items-center rounded-[4px] border border-[var(--hairline-strong)] text-[var(--fg)] hover:border-[#FF6B4A]"
                aria-label={`Inbox, ${alertCount} active advisories`}
              >
                <Bell className="size-4" strokeWidth={1.6} aria-hidden />
                {alertCount > 0 ? (
                  <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-[#FF6B4A] font-mono text-[9px] font-bold text-[#0B2A3A]">
                    {alertCount}
                  </span>
                ) : null}
              </Link>
            </div>
          </header>

          <main id="main" className="mx-auto w-full max-w-[1480px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
            {children}
          </main>

          <footer className="border-t border-[var(--hairline)] px-6 py-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
            AVEN · Baybayin Cove Resort · Sitio Dalampasigan, Brgy. Look · Kita-kits sa shift.
          </footer>
        </div>

        {/* Cmd/Ctrl+K Command Palette */}
        <AnimatePresence>
          {cmdOpen ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCmdOpen(false)}
              className="fixed inset-0 z-[160] grid place-items-start justify-center bg-[#0B2A3A]/55 px-4 pt-24 backdrop-blur-xs"
            >
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.12 }}
                onClick={(e) => e.stopPropagation()}
                className="surface-paper w-full max-w-lg overflow-hidden rounded-[14px] shadow-tide-lg"
              >
                <div className="flex items-center gap-2.5 border-b border-[var(--hairline)] px-4 py-3">
                  <Command className="size-4 text-[#1F7A8C]" strokeWidth={1.7} aria-hidden />
                  <input
                    autoFocus
                    value={cmdQuery}
                    onChange={(e) => setCmdQuery(e.target.value)}
                    placeholder="Jump to any AVEN workspace (attendance, reports, 201 files…)"
                    className="w-full bg-transparent text-[13.5px] text-[var(--fg)] outline-none placeholder:text-[var(--fg-muted)]"
                  />
                  <button
                    type="button"
                    onClick={() => setCmdOpen(false)}
                    className="font-mono text-[10px] uppercase text-[var(--fg-muted)]"
                  >
                    ESC
                  </button>
                </div>
                <ul className="max-h-[320px] overflow-y-auto p-2">
                  {cmdMatches.map((item) => (
                    <li key={item.href}>
                      <button
                        type="button"
                        onClick={() => {
                          setCmdOpen(false);
                          setCmdQuery("");
                          router.push(item.href);
                        }}
                        className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left text-[13.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[#0B2A3A] hover:text-[#F8F5EE]"
                      >
                        <item.icon className="size-4 opacity-70" strokeWidth={1.6} aria-hidden />
                        <span>{item.label}</span>
                        <span className="ml-auto font-mono text-[10px] opacity-60">
                          {item.href}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </Tooltip.Provider>
  );
}
