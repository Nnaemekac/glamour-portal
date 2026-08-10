"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/header";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import StaffForm from "@/components/forms/staff-form";
import { apiError, staffApi } from "@/lib/api";
import type { AdminUser } from "@/lib/types";

export default function EditStaffPage() {
  const { id } = useParams<{ id: string }>();
  const [staff, setStaff] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await staffApi.get(id);
      setStaff(res.data);
    } catch (err) {
      setError(apiError(err, "Failed to load staff member"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Edit staff" />
      <main className="flex-1 p-6 max-w-3xl mx-auto w-full space-y-4">
        <Link
          href={`/super/admins/${id}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft size={13} />
          Back to staff member
        </Link>
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !staff ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Staff member not found"} onRetry={load} />
          </div>
        ) : (
          <StaffForm staff={staff} />
        )}
      </main>
    </div>
  );
}
