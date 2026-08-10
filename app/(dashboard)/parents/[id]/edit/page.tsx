"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/header";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ParentForm from "@/components/forms/parent-form";
import { apiError, parentsApi } from "@/lib/api";
import type { Parent } from "@/lib/types";

export default function EditParentPage() {
  const { id } = useParams<{ id: string }>();
  const [parent, setParent] = useState<Parent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await parentsApi.get(id);
      setParent(res.data);
    } catch (err) {
      setError(apiError(err, "Failed to load parent"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Edit parent" />
      <main className="flex-1 p-6 max-w-3xl mx-auto w-full space-y-4">
        <Link
          href={`/parents/${id}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft size={13} />
          Back to parent
        </Link>
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !parent ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Parent not found"} onRetry={load} />
          </div>
        ) : (
          <ParentForm parent={parent} />
        )}
      </main>
    </div>
  );
}
