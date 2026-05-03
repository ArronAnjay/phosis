"use client";

import useSWR from "swr";
import { RefreshCw, Loader2, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Transaction } from "@/lib/firebase";
import { formatCurrency } from "@/lib/qris";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function AdminTransactionsPage() {
  const {
    data: transactionsData,
    isLoading,
    mutate,
  } = useSWR<{ transactions: Transaction[] }>(
    "/api/admin/transactions",
    fetcher
  );

  const transactions = transactionsData?.transactions || [];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="flex items-center justify-between px-8 py-6">
          <div>
            <h1 className="text-2xl font-bold">Transaksi</h1>
            <p className="text-muted-foreground">
              Lihat semua riwayat transaksi
            </p>
          </div>
          <Button variant="outline" onClick={() => mutate()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="p-8">
        {isLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center">
            <Receipt className="h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">Belum ada transaksi</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Transaksi akan muncul di sini setelah ada pembelian
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Order ID
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Tipe
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Jumlah
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium">
                    Tanggal
                  </th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-4 py-3 font-mono text-sm">
                      {tx.orderId}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className="rounded-full bg-muted px-2 py-1 text-xs">
                        {tx.type === "bundle" ? "Bundle" : "Satuan"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {tx.createdAt
                        ? new Date(tx.createdAt.seconds * 1000).toLocaleString(
                            "id-ID"
                          )
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
      className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
        styles[status] || styles.pending
      }`}
    >
      {labels[status] || status}
    </span>
  );
}
