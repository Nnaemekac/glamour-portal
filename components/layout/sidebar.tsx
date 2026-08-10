"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarDays,
  CreditCard,
  BarChart3,
  Building2,
  LogOut,
  UserCog,
  TrendingUp,
  FlaskConical,
  DollarSign,
  HeartHandshake,
  CalendarRange,
  Megaphone,
  ClipboardList,
} from "lucide-react";
import clsx from "clsx";
import { clearAuth, getRole } from "@/lib/auth";
import { useEffect, useState } from "react";
import ConfirmModal from "@/components/ui/confirm-modal";

const adminNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: GraduationCap },
  { href: "/teachers", label: "Teachers", icon: Users },
  { href: "/parents", label: "Parents", icon: HeartHandshake },
  { href: "/enrollments", label: "Enrollments", icon: ClipboardList },
  { href: "/classes", label: "Classes", icon: BookOpen },
  { href: "/subjects", label: "Subjects", icon: FlaskConical },
  { href: "/timetable", label: "Timetable", icon: CalendarRange },
  { href: "/sessions", label: "Sessions", icon: CalendarDays },
  { href: "/announcements", label: "Announcements", icon: Megaphone },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/branches", label: "Branch Profile", icon: Building2 },
  { href: "/reports", label: "Reports", icon: BarChart3 },
];

const superNav = [
  { href: "/super", label: "Overview", icon: LayoutDashboard },
  { href: "/super/branches", label: "Branches", icon: Building2 },
  { href: "/super/admins", label: "Staff", icon: UserCog },
  { href: "/super/fees", label: "Fees", icon: DollarSign },
  { href: "/super/analytics", label: "Analytics", icon: TrendingUp },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    setRole(getRole());
  }, []);

  const navItems = role === "SUPER_ADMIN" ? superNav : adminNav;

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 w-56 flex flex-col bg-[#111827] border-r border-white/[0.06]">
      <div className="px-4 h-14 flex items-center border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="Glamour Schools"
            width={28}
            height={28}
            className="rounded object-contain bg-white p-0.5 flex-shrink-0"
          />
          <span className="text-white font-semibold text-sm tracking-tight">Glamour</span>
        </div>
        {role === "SUPER_ADMIN" && (
          <span className="ml-auto text-[10px] font-medium text-[#6B7280] border border-white/10 rounded px-1.5 py-0.5">
            Super
          </span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/super" && item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={clsx(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors",
                  active
                    ? "bg-[#1B3A8E]/[0.25] text-white"
                    : "text-[#9CA3AF] hover:text-white hover:bg-white/[0.05]"
                )}
              >
                <item.icon size={15} />
                {item.label}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="px-2 pb-4 border-t border-white/[0.06] pt-2">
        <button
          onClick={() => setLogoutOpen(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#9CA3AF] hover:text-red-400 hover:bg-red-400/5 transition-colors"
        >
          <LogOut size={15} />
          Logout
        </button>
      </div>
      <ConfirmModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="Log out"
        description="You'll need to sign in again to access the dashboard."
        confirmLabel="Log out"
        onConfirm={handleLogout}
      />
    </aside>
  );
}
