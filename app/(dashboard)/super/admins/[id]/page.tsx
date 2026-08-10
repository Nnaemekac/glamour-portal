"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Building2, Pencil, Plus, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import Select from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import { apiError, branchesApi, staffApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AdminUser, Branch } from "@/lib/types";

export default function StaffViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [staff, setStaff] = useState<AdminUser | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [assigned, setAssigned] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [saving, setSaving] = useState(false);
  const [removeState, setRemoveState] = useState<Branch | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await staffApi.get(id);
      setStaff(res.data);
    } catch (err) {
      setError(apiError(err, "Failed to load staff member"));
      setLoading(false);
      return;
    }

    try {
      const branchRes = await branchesApi.list({ limit: 100 });
      const all = branchRes.data.data;
      setBranches(all);
      const memberships = await Promise.allSettled(
        all.map((b) => branchesApi.getAdmins(b.id))
      );
      const mine: Branch[] = [];
      memberships.forEach((m, i) => {
        if (m.status === "fulfilled" && m.value.data.data.some((a) => a.id === id)) {
          mine.push(all[i]);
        }
      });
      setAssigned(mine);
    } catch {
      setBranches([]);
      setAssigned([]);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const assignedIds = new Set(assigned.map((b) => b.id));
  const availableBranches = branches.filter((b) => !assignedIds.has(b.id));

  async function assignBranch() {
    if (!selectedBranch) return;
    setSaving(true);
    try {
      await branchesApi.assignAdmin(selectedBranch, id);
      toast.success("Branch assigned");
      setAssignOpen(false);
      setSelectedBranch("");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to assign branch"));
    } finally {
      setSaving(false);
    }
  }

  async function removeBranch() {
    if (!removeState) return;
    const branchId = removeState.id;
    setRemoveState(null);
    try {
      await branchesApi.removeAdmin(branchId, id);
      toast.success("Branch access removed");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to remove branch access"));
    }
  }

  async function remove() {
    setConfirmOpen(false);
    try {
      await staffApi.delete(id);
      toast.success("Staff member deleted");
      router.push("/super/admins");
    } catch (err) {
      toast.error(apiError(err, "Failed to delete staff member"));
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Staff member" />
      <main className="flex-1 p-6 max-w-4xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !staff ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Staff member not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/super/admins"
              backLabel="Back to staff"
              title={`${staff.first_name} ${staff.last_name}`}
              subtitle={staff.email}
              avatar={{ firstName: staff.first_name, lastName: staff.last_name }}
              meta={
                <>
                  <Badge status={staff.is_active ? "ACTIVE" : "INACTIVE"}>{staff.is_active ? "Active" : "Inactive"}</Badge>
                  <Badge variant="neutral">{staff.role}</Badge>
                  <Badge variant={assigned.length ? "info" : "warning"}>
                    {assigned.length ? `${assigned.length} branch${assigned.length > 1 ? "es" : ""}` : "No branch"}
                  </Badge>
                </>
              }
              actions={
                <>
                  <Link href={`/super/admins/${staff.id}/edit`}>
                    <Button size="sm"><Pencil size={13} /> Edit</Button>
                  </Link>
                  <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
                    <Trash2 size={13} /> Delete
                  </Button>
                </>
              }
            />

            {assigned.length === 0 && (
              <div className="flex items-start gap-2.5 text-[12px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 py-3">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <p>
                  This admin is not assigned to any branch. They can sign in, but every page will fail
                  and log them straight back out until a branch is assigned below.
                </p>
              </div>
            )}

            <DetailCard
              title="Branch access"
              delay={0.04}
              action={
                <Button size="sm" variant="secondary" onClick={() => setAssignOpen(true)}>
                  <Plus size={13} /> Assign branch
                </Button>
              }
            >
              {assigned.length === 0 ? (
                <p className="px-5 py-8 text-[13px] text-[#9CA3AF] text-center">
                  No branches assigned yet.
                </p>
              ) : (
                <div className="px-5 py-4 flex flex-wrap gap-2">
                  {assigned.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] pl-3 pr-1.5 py-1.5 text-[12px] text-[#374151]"
                    >
                      <Building2 size={12} className="text-[#9CA3AF]" />
                      <span className="font-medium">{b.name}</span>
                      {b.city && <span className="text-[#9CA3AF]">{b.city}</span>}
                      <button
                        onClick={() => setRemoveState(b)}
                        className="p-1 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                        title="Remove access"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </DetailCard>

            <DetailCard title="Account details" delay={0.08}>
              <DetailGrid>
                <DetailRow label="First name" value={staff.first_name} />
                <DetailRow label="Last name" value={staff.last_name} />
                <DetailRow label="Email" value={staff.email} />
                <DetailRow label="Phone" value={staff.phone} />
                <DetailRow label="Role" value={staff.role} />
                <DetailRow label="Added" value={formatDate(staff.created_at)} />
              </DetailGrid>
            </DetailCard>
          </>
        )}
      </main>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign branch">
        <div className="space-y-4">
          <Select
            label="Branch"
            options={availableBranches.map((b) => ({
              label: b.city ? `${b.name} — ${b.city}` : b.name,
              value: b.id,
            }))}
            placeholder={availableBranches.length ? "Select a branch" : "Already assigned to every branch"}
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
          />
          <p className="text-[12px] text-[#9CA3AF] bg-[#F9FAFB] rounded-lg px-3 py-2.5">
            A branch admin only sees students, teachers, classes and payments for the branches
            assigned here.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAssignOpen(false)}>Cancel</Button>
            <Button type="button" loading={saving} disabled={!selectedBranch} onClick={assignBranch}>Assign</Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!removeState}
        onClose={() => setRemoveState(null)}
        title="Remove branch access"
        description={removeState ? `This admin will lose access to ${removeState.name}.` : undefined}
        confirmLabel="Remove"
        onConfirm={removeBranch}
      />

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete staff member"
        description="This account will be permanently removed."
        confirmLabel="Delete"
        onConfirm={remove}
      />
    </div>
  );
}
