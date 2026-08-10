"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Search, UserCog, Pencil, Trash2, Eye, AlertTriangle } from "lucide-react";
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
import { apiError, branchesApi, staffApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { AdminUser, Pagination } from "@/lib/types";

export default function StaffListPage() {
  const router = useRouter();
  const [staff, setStaff] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const [branchesByAdmin, setBranchesByAdmin] = useState<Record<string, string[]>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await staffApi.list({ page, limit: 20 });
      setStaff(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(apiError(err, "Failed to load staff"));
      setLoading(false);
      return;
    }

    try {
      const branchRes = await branchesApi.list({ limit: 100 });
      const all = branchRes.data.data;
      const memberships = await Promise.allSettled(all.map((b) => branchesApi.getAdmins(b.id)));
      const map: Record<string, string[]> = {};
      memberships.forEach((m, i) => {
        if (m.status !== "fulfilled") return;
        m.value.data.data.forEach((a) => {
          map[a.id] = [...(map[a.id] ?? []), all[i].name];
        });
      });
      setBranchesByAdmin(map);
    } catch {
      setBranchesByAdmin({});
    }
    setLoading(false);
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? staff.filter((s) => {
        const q = search.toLowerCase();
        return (
          s.first_name.toLowerCase().includes(q) ||
          s.last_name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
        );
      })
    : staff;

  function remove(id: string, name: string) {
    setConfirmState({
      title: "Delete staff member",
      description: `${name} will lose access permanently.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await staffApi.delete(id);
          toast.success("Staff member deleted");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to delete staff member"));
        }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Staff" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-64 placeholder-[#9CA3AF]"
            />
          </div>
          <Button onClick={() => router.push("/super/admins/new")}>
            <Plus size={14} /> Add staff
          </Button>
        </div>

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6]">
            <span className="text-[12px] text-[#9CA3AF]">{pagination.total} staff members</span>
          </div>

          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={UserCog}
              title="No staff found"
              description={search ? "Try a different name or email." : "Add your first branch administrator."}
              action={!search ? { label: "Add staff", onClick: () => router.push("/super/admins/new") } : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Phone</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Branches</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Added</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/super/admins/${s.id}`} className="flex items-center gap-3 group/name">
                          <Avatar firstName={s.first_name} lastName={s.last_name} />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium text-[#111827] group-hover/name:text-[#1B3A8E] transition-colors truncate">
                              {s.first_name} {s.last_name}
                            </span>
                            <span className="block text-[11px] text-[#9CA3AF] mt-0.5 truncate">{s.email}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">{s.phone ?? <span className="text-[#D1D5DB]">—</span>}</td>
                      <td className="px-5 py-3.5">
                        {branchesByAdmin[s.id]?.length ? (
                          <div className="flex flex-wrap gap-1">
                            {branchesByAdmin[s.id].map((n) => (
                              <Badge key={n} variant="info">{n}</Badge>
                            ))}
                          </div>
                        ) : (
                          <Link href={`/super/admins/${s.id}`} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#B45309] hover:underline">
                            <AlertTriangle size={12} /> Assign a branch
                          </Link>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{formatDate(s.created_at)}</td>
                      <td className="px-5 py-3.5">
                        <Badge status={s.is_active ? "ACTIVE" : "INACTIVE"}>{s.is_active ? "Active" : "Inactive"}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <Link href={`/super/admins/${s.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link href={`/super/admins/${s.id}/edit`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Edit">
                            <Pencil size={13} />
                          </Link>
                          <button onClick={() => remove(s.id, `${s.first_name} ${s.last_name}`)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors" title="Delete">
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
