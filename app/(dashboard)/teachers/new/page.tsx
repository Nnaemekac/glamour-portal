"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/header";
import TeacherForm from "@/components/forms/teacher-form";

export default function NewTeacherPage() {
  return (
    <div className="flex-1 flex flex-col">
      <Header title="Add teacher" />
      <main className="flex-1 p-6 max-w-3xl mx-auto w-full space-y-4">
        <Link
          href="/teachers"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft size={13} />
          Back to teachers
        </Link>
        <TeacherForm />
      </main>
    </div>
  );
}
