"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  CalendarRange,
  Car,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  EyeOff,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ScanLine,
  ScrollText,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { usePreferences } from "@/lib/i18n";
import { can, ROLE_LABEL, isRole, type Permission } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import ScannerProvider, { useOptionalScanner } from "@/components/gate/ScannerProvider";
import GlobalScanToast from "@/components/gate/ScanVerdict";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission?: Permission;
  aliases?: string[];
}

interface AppShellProps {
  children: ReactNode;
  onSite: number;
  scheduled: number;
  insideNow: number;
  pendingApprovals: number;
  userName: string;
  userRole: string;
  userEmail: string;
}

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Gate",
    items: [
      { href: "/app/gates", label: "Gate console", icon: ScanLine, permission: "gate.scan" },
      { href: "/app/access-logs", label: "Access logs", icon: History, permission: "logs.view" },
      { href: "/app/vehicles", label: "Vehicle passes", icon: Car, permission: "vehicles.view" },
      { href: "/app/id-cards", label: "ID cards & stickers", icon: CreditCard, permission: "workers.view" },
    ],
  },
  {
    label: "Workforce",
    items: [
      { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "workforce.view" },
      { href: "/app/employees", label: "Employees", icon: Users, permission: "workers.view" },
      { href: "/app/attendance", label: "Attendance", icon: ClipboardList, permission: "workforce.view" },
      { href: "/app/schedule", label: "Schedules", icon: CalendarRange, permission: "workforce.view" },
      { href: "/app/assignments", label: "Work assignments", icon: ClipboardCheck, permission: "workforce.manage" },
      { href: "/app/supervisor", label: "Approvals", icon: ShieldCheck, permission: "workforce.manage" },
      { href: "/app/performance", label: "Performance", icon: Award, permission: "workforce.manage" },
    ],
  },
  {
    label: "Records",
    items: [
      { href: "/app/reports", label: "Reports", icon: FileSpreadsheet, permission: "reports.view" },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/app/users", label: "User accounts", icon: UserCog, permission: "users.manage" },
      { href: "/app/audit", label: "Audit log", icon: ScrollText, permission: "audit.view" },
      { href: "/app/system", label: "System monitor", icon: Server, permission: "system.view" },
      { href: "/app/settings", label: "Settings", icon: Settings },
    ],
  },
];

function isActive(item: NavItem, pathname: string) {
  return [item.href, ...(item.aliases ?? [])].some(
    (h) => pathname === h || pathname.startsWith(`${h}/`),
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Header chip: USB scanner readiness + people inside. Updates after every scan. */
function GateStrip({ initialInside }: { initialInside: number }) {
  const scanner = useOptionalScanner();
  const [inside, setInside] = useState(initialInside);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/gate/stats?period=today", { cache: "no-store" });
      if (!res.ok) return;
      const j = (await res.json()) as { insideNow?: number };
      if (typeof j.insideNow === "number") setInside(j.insideNow);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!scanner?.available) return;
    const unsub = scanner.subscribe((o) => {
      if (o.allowed) void refresh();
    });
    // Scans from other desks and gate controllers show up within 20 s.
    const id = window.setInterval(() => void refresh(), 20_000);
    return () => {
      unsub();
      window.clearInterval(id);
    };
  }, [scanner, refresh]);

  if (!scanner?.available) return null;
  const on = scanner.prefs.enabled && scanner.policy.globalScannerEnabled;
  return (
    <Link
      href="/app/gates"
      className="hidden items-center gap-3 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] py-1 pl-1 pr-3 text-[12.5px] hover:border-[#0A5C8A] md:inline-flex"
      title="Open the gate console"
    >
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[4px] px-2 py-1 font-semibold",
          on ? "bg-[#F0B323] text-[#14212B]" : "bg-[var(--surface-muted)] text-[var(--fg-muted)]",
        )}
      >
        <ScanLine className="size-3.5" aria-hidden />
        {scanner.busy || scanner.queued > 0 ? "Scanning…" : on ? "Scanner ready" : "Scanner off"}
      </span>
      <span className="text-[var(--fg-muted)]">
        <strong className="font-bold tabular-nums text-[var(--fg-heading)]">{inside}</strong> inside
      </span>
    </Link>
  );
}

export default function AppShell(props: AppShellProps) {
  const canScan = can(props.userRole, "gate.scan");
  return (
    <ScannerProvider enabled={canScan}>
      <ShellInner {...props} />
      <GlobalScanToast />
    </ScannerProvider>
  );
}

function ShellInner({
  children,
  onSite,
  scheduled,
  insideNow,
  pendingApprovals,
  userName,
  userRole,
  userEmail,
}: AppShellProps) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { locale, toggleLocale, theme, toggleTheme, maskMode, toggleMaskMode } = usePreferences();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((i) => !i.permission || can(userRole, i.permission)),
      })).filter((g) => g.items.length > 0),
    [userRole],
  );
  const allItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const currentItem = allItems.find((item) => isActive(item, pathname));
  const pageTitle = currentItem?.label ?? "IS SYSTEM";
  const groupLabel = groups.find((g) => g.items.includes(currentItem as NavItem))?.label;

  const cmdMatches = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const list: NavItem[] = [
      ...allItems,
    ];
    if (!q) return list.slice(0, 9);
    return list.filter((i) => i.label.toLowerCase().includes(q) || i.href.includes(q));
  }, [cmdQuery, allItems]);

  const signOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  const roleLabel = isRole(userRole) ? ROLE_LABEL[userRole] : userRole;

  const nav = (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4 no-scrollbar" aria-label="Workspace">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-2.5 pb-1.5 text-[12px] font-semibold text-[#8E9BA7]">{group.label}</p>
          <ul className="flex flex-col gap-px">
            {group.items.map((item) => {
              const active = isActive(item, pathname);
              const badge =
                item.href === "/app/supervisor" ? pendingApprovals : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13.5px] font-medium transition-colors",
                      active
                        ? "bg-white/10 text-white"
                        : "text-[#C5CED6] hover:bg-white/5 hover:text-white",
                    )}
                  >
                    {active ? (
                      <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-[#F0B323]" aria-hidden />
                    ) : null}
                    <item.icon
                      className={cn("size-4 shrink-0", active ? "text-[#F0B323]" : "text-[#8E9BA7]")}
                      strokeWidth={1.8}
                      aria-hidden
                    />
                    <span className="truncate">{item.label}</span>
                    {badge > 0 ? (
                      <span className="ml-auto rounded-full bg-white/12 px-1.5 text-[11px] font-bold tabular-nums text-white">
                        {badge}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link href="/app" className="block">
      <div className="barrier-stripe h-1.5" aria-hidden />
      <div className="flex items-center gap-2.5 px-5 pb-3 pt-4">
        <span className="grid size-8 place-items-center rounded-md bg-[#F0B323] text-[13px] font-black text-[#14212B]">
          IS
        </span>
        <span className="leading-tight">
          <span className="block text-[15px] font-bold text-white">IS SYSTEM</span>
          <span className="block text-[12px] text-[#8E9BA7]">AVEN Baybayin Cove</span>
        </span>
      </div>
    </Link>
  );

  const userCard = (
    <div className="border-t border-white/8 p-3">
      <div className="flex items-center gap-2.5 rounded-md px-2 py-2">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#1E3242] text-[12px] font-bold text-white">
          {initials(userName)}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[13px] font-semibold text-white">{userName}</span>
          <span className="block truncate text-[12px] text-[#8E9BA7]" title={userEmail}>
            {roleLabel}
          </span>
        </span>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="grid size-8 place-items-center rounded-md text-[#C5CED6] hover:bg-white/8 hover:text-white disabled:opacity-50"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="size-4" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[244px] flex-col bg-[#14212B] lg:flex">
        {brand}
        {nav}
        {userCard}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[60] bg-[#14212B]/60 lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 z-[70] flex w-[264px] flex-col bg-[#14212B] lg:hidden"
            >
              <div className="relative">
                {brand}
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="absolute right-3 top-5 grid size-8 place-items-center rounded-md text-white hover:bg-white/8"
                  aria-label="Close menu"
                >
                  <X className="size-4" />
                </button>
              </div>
              {nav}
              {userCard}
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      <div className="lg:pl-[244px]">
        <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-[var(--surface)]">
          <div className="mx-auto flex w-full max-w-[1440px] items-center gap-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid size-9 place-items-center rounded-md border border-[var(--hairline-strong)] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </button>

            <div className="min-w-0 flex-1">
              {groupLabel ? <p className="text-[12px] text-[var(--fg-muted)]">{groupLabel}</p> : null}
              <h1 className="truncate text-[18px] font-bold text-[var(--fg-heading)]">{pageTitle}</h1>
            </div>

            <GateStrip initialInside={insideNow} />

            {can(userRole, "workforce.view") ? (
              <span
                className="hidden items-center gap-1.5 text-[12.5px] text-[var(--fg-muted)] xl:inline-flex"
                title="Staff clocked in versus scheduled today"
              >
                <span className="size-2 rounded-full bg-[#1E8E5A]" aria-hidden />
                <strong className="tabular-nums text-[var(--fg-heading)]">{onSite}</strong>/{scheduled} on duty
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden h-9 items-center gap-2 rounded-md border border-[var(--hairline-strong)] px-3 text-[13px] text-[var(--fg-muted)] hover:border-[#0A5C8A] sm:inline-flex"
            >
              <Search className="size-3.5" aria-hidden />
              Go to page
              <kbd className="rounded border border-[var(--hairline-strong)] px-1 font-mono text-[11px]">Ctrl K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              className="hidden h-9 items-center rounded-md border border-[var(--hairline-strong)] px-2.5 text-[12.5px] font-semibold sm:inline-flex"
              aria-label={`Language: ${locale === "en" ? "English" : "Filipino"}. Switch language.`}
            >
              {locale === "en" ? "EN" : "FIL"}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="grid size-9 place-items-center rounded-md border border-[var(--hairline-strong)]"
              aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            >
              {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </button>

            <button
              type="button"
              onClick={toggleMaskMode}
              className={cn(
                "grid size-9 place-items-center rounded-md border transition-colors",
                maskMode
                  ? "border-[#F0B323] bg-[#F0B323]/20 text-[#7A5200]"
                  : "border-[var(--hairline-strong)] hover:border-[#0A5C8A]",
              )}
              aria-pressed={maskMode}
              aria-label="Hide personal data on screen (for presentations)"
              title="Hide personal data on screen"
            >
              <EyeOff className="size-4" aria-hidden />
            </button>

          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Command palette */}
      <AnimatePresence>
        {cmdOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCmdOpen(false)}
            className="fixed inset-0 z-[160] flex items-start justify-center bg-[#14212B]/50 px-4 pt-24"
          >
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label="Go to page"
              className="w-full max-w-lg overflow-hidden rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--surface)] shadow-tide-lg"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const first = cmdMatches[0];
                  if (first) {
                    setCmdOpen(false);
                    setCmdQuery("");
                    router.push(first.href);
                  }
                }}
                className="flex items-center gap-2.5 border-b border-[var(--hairline)] px-4 py-3"
              >
                <Search className="size-4 text-[var(--fg-muted)]" aria-hidden />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Type a page name…"
                  className="w-full bg-transparent text-[14px] outline-none placeholder:text-[var(--fg-muted)]"
                />
                <kbd className="rounded border border-[var(--hairline-strong)] px-1 font-mono text-[11px] text-[var(--fg-muted)]">Esc</kbd>
              </form>
              <ul className="max-h-[340px] overflow-y-auto p-1.5">
                {cmdMatches.length === 0 ? (
                  <li className="px-3 py-6 text-center text-[13px] text-[var(--fg-muted)]">
                    No page matches “{cmdQuery}”.
                  </li>
                ) : null}
                {cmdMatches.map((item) => (
                  <li key={item.href}>
                    <button
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        setCmdQuery("");
                        router.push(item.href);
                      }}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[14px] font-medium hover:bg-[var(--surface-muted)]"
                    >
                      <item.icon className="size-4 text-[var(--fg-muted)]" aria-hidden />
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
