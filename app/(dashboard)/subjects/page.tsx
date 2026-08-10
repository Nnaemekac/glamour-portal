"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Pencil, Trash2, FlaskConical, Eye, Search } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import PaginationBar from "@/components/ui/pagination-bar";
import { apiError, subjectsApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { Subject, Pagination } from "@/lib/types";

export default function SubjectsPage() {
  const router = useRouter();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const { levels, derived, loading: levelsLoading } = useClassArms();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await subjectsApi.list({
        page,
        limit: 20,
        class_level_id: levelFilter || undefined,
      });
      setSubjects(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(apiError(err, "Failed to load subjects"));
    } finally {
      setLoading(false);
    }
  }, [page, levelFilter]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? subjects.filter((s) => {
        const q = search.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
      })
    : subjects;

  const levelName = (id?: string | null) => levels.find((l) => l.id === id)?.name ?? null;

  function deleteSubject(id: string, name: string) {
    setConfirmState({
      title: "Delete subject",
      description: `${name} and all related offerings, assignments and exam data will be removed.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await subjectsApi.delete(id);
          toast.success("Subject deleted");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to delete subject"));
        }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Subjects" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                placeholder="Search subject or code"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-60 placeholder-[#9CA3AF]"
              />
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              <button
                onClick={() => { setLevelFilter(""); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                  levelFilter === ""
                    ? "bg-[#111827] text-white"
                    : "bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB]"
                }`}
              >
                All classes
              </button>
              {levels.map((l) => (
                <button
                  key={l.id}
                  onClick={() => { setLevelFilter(l.id); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                    levelFilter === l.id
                      ? "bg-[#111827] text-white"
                      : "bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB]"
                  }`}
                >
                  {l.name}
                </button>
              ))}
              {!levelsLoading && levels.length === 0 && (
                <span className="text-[12px] text-[#9CA3AF]">No class levels available to filter by</span>
              )}
            </div>
          </div>
          <Button onClick={() => router.push("/subjects/new")}>
            <Plus size={14} /> New subject
          </Button>
        </div>

        {derived && levels.length > 0 && (
          <p className="text-[12px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2.5">
            The class list endpoint is not mounted on the API, so these class filters are rebuilt from
            existing teacher assignments. Levels with no assigned teacher will not appear.
          </p>
        )}

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6]">
            <span className="text-[12px] text-[#9CA3AF]">
              {pagination.total} subject{pagination.total !== 1 ? "s" : ""}
              {levelFilter && ` in ${levelName(levelFilter) ?? "selected class"}`}
            </span>
          </div>

          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No subjects found"
              description={search || levelFilter ? "Try a different search or class filter." : "Add your first subject to get started."}
              action={!search && !levelFilter ? { label: "New subject", onClick: () => router.push("/subjects/new") } : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Subject</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Code</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class level</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Type</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/subjects/${s.id}`} className="block group/name">
                          <span className="block text-[13px] font-medium text-[#111827] group-hover/name:text-[#1B3A8E] transition-colors">{s.name}</span>
                          {s.description && <span className="block text-[11px] text-[#9CA3AF] mt-0.5 truncate max-w-md">{s.description}</span>}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{s.code}</td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                        {levelName(s.class_level_id) ?? <span className="text-[#D1D5DB]">All levels</span>}
                      </td>
                      <td className="px-5 py-3.5"><Badge variant="neutral">{s.is_elective ? "Elective" : "Compulsory"}</Badge></td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <Link href={`/subjects/${s.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link href={`/subjects/${s.id}/edit`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Edit">
                            <Pencil size={13} />
                          </Link>
                          <button onClick={() => deleteSubject(s.id, s.name)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors" title="Delete">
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
