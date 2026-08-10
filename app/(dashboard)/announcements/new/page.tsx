"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/header";
import AnnouncementForm from "@/components/forms/announcement-form";

export default function NewAnnouncementPage() {
  return (
    <div className="flex-1 flex flex-col">
      <Header title="New announcement" />
      <main className="flex-1 p-6 max-w-3xl mx-auto w-full space-y-4">
        <Link
          href="/announcements"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft size={13} />
          Back to announcements
        </Link>
        <AnnouncementForm />
      </main>
    </div>
  );
}
