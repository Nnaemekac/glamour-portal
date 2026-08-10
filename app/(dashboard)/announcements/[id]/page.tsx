"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil, Send, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import { announcementsApi, apiError } from "@/lib/api";
import { formatDateTime, titleCase } from "@/lib/format";
import type { Announcement } from "@/lib/types";

export default function AnnouncementViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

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

  async function togglePublish() {
    if (!announcement) return;
    setPublishing(true);
    try {
      await announcementsApi.update(id, { is_published: !announcement.is_published });
      toast.success(announcement.is_published ? "Announcement unpublished" : "Announcement published");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to update announcement"));
    } finally {
      setPublishing(false);
    }
  }

  async function remove() {
    setConfirmOpen(false);
    try {
      await announcementsApi.delete(id);
      toast.success("Announcement deleted");
      router.push("/announcements");
    } catch (err) {
      toast.error(apiError(err, "Failed to delete announcement"));
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Announcement" />
      <main className="flex-1 p-6 max-w-4xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !announcement ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Announcement not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/announcements"
              backLabel="Back to announcements"
              title={announcement.title}
              subtitle={`Posted ${formatDateTime(announcement.created_at)}`}
              meta={
                <>
                  <Badge variant={announcement.is_published ? "success" : "neutral"}>
                    {announcement.is_published ? "Published" : "Draft"}
                  </Badge>
                  <Badge variant="info">{titleCase(announcement.audience)}</Badge>
                  <Badge variant="neutral">{announcement.branch_name ?? "All branches"}</Badge>
                </>
              }
              actions={
                <>
                  <Button variant="secondary" size="sm" loading={publishing} onClick={togglePublish}>
                    <Send size={13} /> {announcement.is_published ? "Unpublish" : "Publish"}
                  </Button>
                  <Link href={`/announcements/${announcement.id}/edit`}>
                    <Button size="sm"><Pencil size={13} /> Edit</Button>
                  </Link>
                  <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
                    <Trash2 size={13} /> Delete
                  </Button>
                </>
              }
            />

            <DetailCard title="Content" delay={0.04}>
              <p className="px-5 py-5 text-[13px] leading-relaxed text-[#374151] whitespace-pre-wrap">
                {announcement.content}
              </p>
            </DetailCard>

            <DetailCard title="Details" delay={0.08}>
              <DetailGrid>
                <DetailRow label="Audience" value={titleCase(announcement.audience)} />
                <DetailRow label="Branch" value={announcement.branch_name ?? "All branches"} />
                <DetailRow label="Publish at" value={announcement.publish_at ? formatDateTime(announcement.publish_at) : "Immediately"} />
                <DetailRow label="Expires at" value={announcement.expires_at ? formatDateTime(announcement.expires_at) : "Never"} />
                <DetailRow label="Created" value={formatDateTime(announcement.created_at)} />
                <DetailRow label="Last updated" value={formatDateTime(announcement.updated_at)} />
              </DetailGrid>
            </DetailCard>
          </>
        )}
      </main>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete announcement"
        description="This announcement will be permanently removed."
        confirmLabel="Delete"
        onConfirm={remove}
      />
    </div>
  );
}
