"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Megaphone, Pencil, Trash2, Eye, Search } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import PaginationBar from "@/components/ui/pagination-bar";
import { announcementsApi, apiError } from "@/lib/api";
import { formatDateTime, titleCase } from "@/lib/format";
import { Announcement, Pagination } from "@/lib/types";

const AUDIENCE_FILTERS = [
  { label: "All", value: "" },
  { label: "Everyone", value: "ALL" },
  { label: "Students", value: "STUDENTS" },
  { label: "Teachers", value: "TEACHERS" },
  { label: "Parents", value: "PARENTS" },
  { label: "Staff", value: "STAFF" },
];

export default function AnnouncementsPage() {
  const router = useRouter();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [audience, setAudience] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await announcementsApi.list({ page, limit: 20, audience: audience || undefined });
      setAnnouncements(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(apiError(err, "Failed to load announcements"));
    } finally {
      setLoading(false);
    }
  }, [page, audience]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? announcements.filter((a) => a.title.toLowerCase().includes(search.toLowerCase()))
    : announcements;

  function remove(id: string, title: string) {
    setConfirmState({
      title: "Delete announcement",
      description: `"${title}" will be permanently removed.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await announcementsApi.delete(id);
          toast.success("Announcement deleted");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to delete announcement"));
        }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Announcements" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                placeholder="Search title"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-56 placeholder-[#9CA3AF]"
              />
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {AUDIENCE_FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => { setAudience(f.value); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                    audience === f.value
                      ? "bg-[#111827] text-white"
                      : "bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={() => router.push("/announcements/new")}>
            <Plus size={14} /> New announcement
          </Button>
        </div>

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6]">
            <span className="text-[12px] text-[#9CA3AF]">{pagination.total} announcements</span>
          </div>

          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No announcements yet"
              description={search ? "Try a different title." : "Post your first announcement."}
              action={!search ? { label: "New announcement", onClick: () => router.push("/announcements/new") } : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Title</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Audience</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Branch</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Created</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => (
                    <tr key={a.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/announcements/${a.id}`} className="block group/name max-w-md">
                          <span className="block text-[13px] font-medium text-[#111827] group-hover/name:text-[#1B3A8E] transition-colors truncate">{a.title}</span>
                          <span className="block text-[11px] text-[#9CA3AF] mt-0.5 truncate">{a.content}</span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5"><Badge variant="neutral">{titleCase(a.audience)}</Badge></td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                        {a.branch_name ?? <span className="text-[#9CA3AF]">All branches</span>}
                      </td>
                      <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{formatDateTime(a.created_at)}</td>
                      <td className="px-5 py-3.5">
                        <Badge variant={a.is_published ? "success" : "neutral"}>{a.is_published ? "Published" : "Draft"}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <Link href={`/announcements/${a.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link href={`/announcements/${a.id}/edit`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Edit">
                            <Pencil size={13} />
                          </Link>
                          <button onClick={() => remove(a.id, a.title)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors" title="Delete">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <PaginationBar pagination={pagination} page={page} onPage={setPage} />
        </motion.div>
      </main>

      <ConfirmModal
        open={!!confirmState}
        onClose={() => setConfirmState(null)}
        title={confirmState?.title ?? ""}
        description={confirmState?.description}
        onConfirm={confirmState?.onConfirm ?? (() => {})}
      />
    </div>
  );
}
