"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/header";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import AnnouncementForm from "@/components/forms/announcement-form";
import { announcementsApi, apiError } from "@/lib/api";
import type { Announcement } from "@/lib/types";

export default function EditAnnouncementPage() {
  const { id } = useParams<{ id: string }>();
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await announcementsApi.get(id);
      setAnnouncement(res.data);
    } catch (err) {
      setError(apiError(err, "Failed to load announcement"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Edit announcement" />
      <main className="flex-1 p-6 max-w-3xl mx-auto w-full space-y-4">
        <Link
          href={`/announcements/${id}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft size={13} />
          Back to announcement
        </Link>
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !announcement ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Announcement not found"} onRetry={load} />
          </div>
        ) : (
          <AnnouncementForm announcement={announcement} />
        )}
      </main>
    </div>
  );
}
