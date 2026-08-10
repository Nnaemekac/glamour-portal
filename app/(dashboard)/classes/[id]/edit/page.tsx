"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/header";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ClassForm from "@/components/forms/class-form";
import { apiError, classesApi } from "@/lib/api";
import type { ClassArm } from "@/lib/types";

export default function EditClassPage() {
  const { id } = useParams<{ id: string }>();
  const [arm, setArm] = useState<ClassArm | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await classesApi.getArms();
      const found = res.data.find((a) => a.id === id) ?? null;
      if (!found) setError("Class not found");
      setArm(found);
    } catch (err) {
      setError(apiError(err, "Failed to load class"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Edit class" />
      <main className="flex-1 p-6 max-w-2xl mx-auto w-full space-y-4">
        <Link
          href={`/classes/${id}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft size={13} />
          Back to class
        </Link>
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !arm ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Class not found"} onRetry={load} />
          </div>
        ) : (
          <ClassForm arm={arm} />
        )}
      </main>
    </div>
  );
}
