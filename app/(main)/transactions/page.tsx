"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Loader2, Receipt, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { type Transaction } from "@/lib/firebase";
import { formatCurrency } from "@/lib/qris";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function TransactionsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const { data: transactionsData, isLoading: transactionsLoading } = useSWR<{
    transactions: Transaction[];
  }>(user ? `/api/user/transactions` : null, fetcher);

  const transactions = transactionsData?.transactions || [];

  // Redirect if not logged in
  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight">
            Riwayat Transaksi
          </h1>
          <p className="mt-2 text-muted-foreground">
            Lihat semua riwayat pembelian Anda
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {transactionsLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center">
            <div className="rounded-full bg-muted p-4">
              <Receipt className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-medium">Belum ada transaksi</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Riwayat pembelian Anda akan muncul di sini.
            </p>
            <Button className="mt-6" asChild>
              <Link href="/gallery">
                Jelajahi Galeri
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="rounded-xl border border-border bg-card p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-mono text-sm text-muted-foreground">
                      {tx.orderId}
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      {formatCurrency(tx.amount)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {tx.type === "bundle"
                        ? "Pembelian Bundle"
                        : `${tx.photoIds?.length || 0} foto`}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={tx.status} />
                    <span className="text-sm text-muted-foreground">
                      {tx.createdAt
                        ? new Date(
                            tx.createdAt.seconds * 1000
                          ).toLocaleDateString("id-ID", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })
                        : "-"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    paid: "bg-success/20 text-success",
    pending: "bg-warning/20 text-warning",
    expired: "bg-muted text-muted-foreground",
    failed: "bg-destructive/20 text-destructive",
  };

  const labels: Record<string, string> = {
    paid: "Dibayar",
    pending: "Menunggu",
    expired: "Kedaluwarsa",
    failed: "Gagal",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-sm font-medium ${
        styles[status] || styles.pending
      }`}
    >
      {labels[status] || status}
    </span>
  );
}
