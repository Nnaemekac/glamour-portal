"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { getUser, getRole } from "@/lib/auth";
import { AdminProfile } from "@/lib/types";

interface HeaderProps {
  title: string;
}

export default function Header({ title }: HeaderProps) {
  const [user, setUser] = useState<AdminProfile | null>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    setUser(getUser<AdminProfile>());
    setRole(getRole());
  }, []);

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? "GS";

  return (
    <header className="h-14 bg-white border-b border-[#F3F4F6] flex items-center justify-between px-6 sticky top-0 z-30">
      <h1 className="text-[13px] font-semibold text-[#111827]">{title}</h1>
      <div className="flex items-center gap-2">
        <button className="p-1.5 rounded-lg hover:bg-[#F3F4F6] text-[#9CA3AF] transition-colors">
          <Bell size={16} />
        </button>
        <div className="flex items-center gap-2 pl-2 border-l border-[#F3F4F6]">
          <div className="w-7 h-7 rounded-full bg-[#1B3A8E] flex items-center justify-center text-white text-[11px] font-semibold">
            {initials}
          </div>
          <div className="hidden sm:block leading-tight">
            <p className="text-[12px] font-medium text-[#111827]">{user?.email ?? "Admin"}</p>
            <p className="text-[11px] text-[#9CA3AF]">
              {role === "SUPER_ADMIN" ? "Super Admin" : "Branch Admin"}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
