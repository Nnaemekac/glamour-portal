"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Search, HeartHandshake, Pencil, Trash2, Eye } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Avatar from "@/components/ui/avatar";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import PaginationBar from "@/components/ui/pagination-bar";
import { apiError, parentsApi } from "@/lib/api";
import { Parent, Pagination } from "@/lib/types";

export default function ParentsPage() {
  const router = useRouter();
  const [parents, setParents] = useState<Parent[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await parentsApi.list({ page, limit: 20 });
      setParents(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(apiError(err, "Failed to load parents"));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? parents.filter((p) => {
        const q = search.toLowerCase();
        return (
          p.first_name.toLowerCase().includes(q) ||
          p.last_name.toLowerCase().includes(q) ||
          (p.email ?? "").toLowerCase().includes(q) ||
          (p.phone ?? "").toLowerCase().includes(q)
        );
      })
    : parents;

  function onDelete(id: string, name: string) {
    setConfirmState({
      title: "Delete parent",
      description: `${name} will be permanently removed.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await parentsApi.delete(id);
          toast.success("Parent deleted");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to delete parent"));
        }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Parents" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search name, email or phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-72 placeholder-[#9CA3AF]"
            />
          </div>
          <Button onClick={() => router.push("/parents/new")}>
            <Plus size={14} /> Add parent
          </Button>
        </div>

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6]">
            <span className="text-[12px] text-[#9CA3AF]">{pagination.total} parents</span>
          </div>

          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={HeartHandshake}
              title="No parents found"
              description={search ? "Try a different name, email or phone." : "Add your first parent or guardian."}
              action={!search ? { label: "Add parent", onClick: () => router.push("/parents/new") } : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Phone</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Occupation</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/parents/${p.id}`} className="flex items-center gap-3 group/name">
                          <Avatar src={p.passport_url} firstName={p.first_name} lastName={p.last_name} />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium text-[#111827] group-hover/name:text-[#1B3A8E] transition-colors truncate">
                              {p.first_name} {p.last_name}
                            </span>
                            {p.email && <span className="block text-[11px] text-[#9CA3AF] mt-0.5 truncate">{p.email}</span>}
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                        {p.phone ?? <span className="text-[#D1D5DB]">—</span>}
                        {p.alternate_phone && <span className="block text-[11px] text-[#9CA3AF]">{p.alternate_phone}</span>}
                      </td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                        {p.occupation ?? <span className="text-[#D1D5DB]">—</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge status={p.is_active ? "ACTIVE" : "INACTIVE"}>{p.is_active ? "Active" : "Inactive"}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <Link href={`/parents/${p.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link href={`/parents/${p.id}/edit`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Edit">
                            <Pencil size={13} />
                          </Link>
                          <button onClick={() => onDelete(p.id, `${p.first_name} ${p.last_name}`)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors" title="Delete">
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
