"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import FeeProgress from "@/components/ui/fee-progress";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import { apiError, paymentsApi } from "@/lib/api";
import { formatDate, formatDateTime, formatNaira, titleCase, toNumber } from "@/lib/format";
import type { Payment } from "@/lib/types";

export default function PaymentViewPage() {
  const { id } = useParams<{ id: string }>();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actioning, setActioning] = useState(false);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await paymentsApi.list({ limit: 100 });
      const found = res.data.data.find((p) => p.id === id) ?? null;
      if (!found) setError("Payment not found in the most recent 100 records.");
      setPayment(found);
    } catch (err) {
      setError(apiError(err, "Failed to load payment"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  function approve() {
    setConfirmState({
      title: "Approve payment",
      description: "The invoice balance will be updated to reflect this payment.",
      confirmLabel: "Approve",
      danger: false,
      onConfirm: async () => {
        setConfirmState(null);
        setActioning(true);
        try {
          await paymentsApi.approve(id);
          toast.success("Payment approved");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to approve payment"));
        } finally {
          setActioning(false);
        }
      },
    });
  }

  function reject() {
    setConfirmState({
      title: "Reject payment",
      description: "This payment will be marked as failed.",
      confirmLabel: "Reject",
      onConfirm: async () => {
        setConfirmState(null);
        setActioning(true);
        try {
          await paymentsApi.reject(id);
          toast.success("Payment rejected");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to reject payment"));
        } finally {
          setActioning(false);
        }
      },
    });
  }

  const invoiceTotal = toNumber(payment?.invoice_total);
  const invoiceBalance = toNumber(payment?.invoice_balance);

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Payment" />
      <main className="flex-1 p-6 max-w-4xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !payment ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Payment not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/payments"
              backLabel="Back to payments"
              title={formatNaira(payment.amount)}
              subtitle={
                <>
                  {payment.first_name} {payment.last_name}
                  <span className="mx-2 text-[#D1D5DB]">·</span>
                  <span className="font-mono text-[12px]">{payment.admission_number}</span>
                </>
              }
              avatar={{ firstName: payment.first_name, lastName: payment.last_name }}
              meta={
                <>
                  <Badge status={payment.status}>{payment.status}</Badge>
                  <Badge variant="neutral">{titleCase(payment.payment_method)}</Badge>
                  <Badge variant="info">{payment.term_name} · {payment.session_name}</Badge>
                </>
              }
              actions={
                payment.status === "PENDING" ? (
                  <>
                    <Button variant="success" size="sm" loading={actioning} onClick={approve}>
                      <CheckCircle2 size={13} /> Approve
                    </Button>
                    <Button variant="danger" size="sm" loading={actioning} onClick={reject}>
                      <XCircle size={13} /> Reject
                    </Button>
                  </>
                ) : (
                  <Link href={`/students/${payment.student_id}`}>
                    <Button variant="secondary" size="sm">View student</Button>
                  </Link>
                )
              }
            />

            <DetailCard title="Invoice progress" delay={0.04}>
              <FeeProgress
                total={invoiceTotal}
                paid={invoiceTotal - invoiceBalance}
                balance={invoiceBalance}
                status={invoiceBalance <= 0 ? "PAID" : "PARTIAL"}
              />
            </DetailCard>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <DetailCard title="Payment details" delay={0.08}>
                <DetailGrid>
                  <DetailRow label="Amount" value={formatNaira(payment.amount)} />
                  <DetailRow label="Method" value={titleCase(payment.payment_method)} />
                  <DetailRow label="Status" value={<Badge status={payment.status}>{payment.status}</Badge>} />
                  <DetailRow label="Payment date" value={formatDate(payment.payment_date)} />
                  <DetailRow label="Reference" value={payment.transaction_reference} mono wide />
                  <DetailRow label="Notes" value={payment.notes} wide />
                  <DetailRow label="Recorded" value={formatDateTime(payment.created_at)} />
                  <DetailRow label="Last updated" value={formatDateTime(payment.updated_at)} />
                </DetailGrid>
              </DetailCard>

              <DetailCard title="Student & invoice" delay={0.12}>
                <DetailGrid>
                  <DetailRow
                    label="Student"
                    value={
                      <Link href={`/students/${payment.student_id}`} className="text-[#1B3A8E] hover:underline">
                        {payment.first_name} {payment.last_name}
                      </Link>
                    }
                  />
                  <DetailRow label="Admission number" value={payment.admission_number} mono />
                  <DetailRow label="Term" value={payment.term_name} />
                  <DetailRow label="Session" value={payment.session_name} />
                  <DetailRow label="Invoice total" value={formatNaira(payment.invoice_total)} />
                  <DetailRow label="Invoice balance" value={formatNaira(payment.invoice_balance)} />
                </DetailGrid>
              </DetailCard>
            </div>
          </>
        )}
      </main>

      <ConfirmModal
        open={!!confirmState}
        onClose={() => setConfirmState(null)}
        title={confirmState?.title ?? ""}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        onConfirm={confirmState?.onConfirm ?? (() => {})}
      />
    </div>
  );
}
