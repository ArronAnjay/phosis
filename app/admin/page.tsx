"use client";

import useSWR from "swr";
import {
  Image,
  Package,
  Receipt,
  TrendingUp,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/qris";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

interface Stats {
  totalPhotos: number;
  totalBundles: number;
  totalTransactions: number;
  totalRevenue: number;
  recentTransactions: Array<{
    id: string;
    orderId: string;
    amount: number;
    status: string;
    createdAt: { seconds: number };
  }>;
}

export default function AdminDashboardPage() {
  const {
    data: stats,
    isLoading,
    mutate,
  } = useSWR<Stats>("/api/admin/stats", fetcher);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="flex items-center justify-between px-8 py-6">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">
              Ringkasan penjualan dan statistik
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
        ) : (
          <>
            {/* Stats Grid */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Total Foto"
                value={stats?.totalPhotos || 0}
                icon={Image}
              />
              <StatCard
                title="Total Bundle"
                value={stats?.totalBundles || 0}
                icon={Package}
              />
              <StatCard
                title="Total Transaksi"
                value={stats?.totalTransactions || 0}
                icon={Receipt}
              />
              <StatCard
                title="Total Pendapatan"
                value={formatCurrency(stats?.totalRevenue || 0)}
                icon={TrendingUp}
                isRevenue
              />
            </div>

            {/* Recent Transactions */}
            <div className="mt-8">
              <h2 className="text-lg font-semibold">Transaksi Terbaru</h2>
              <div className="mt-4 rounded-xl border border-border">
                {stats?.recentTransactions &&
                stats.recentTransactions.length > 0 ? (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="px-4 py-3 text-left text-sm font-medium">
                          Order ID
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
                      {stats.recentTransactions.map((tx) => (
                        <tr
                          key={tx.id}
                          className="border-b border-border last:border-0"
                        >
                          <td className="px-4 py-3 text-sm font-mono">
                            {tx.orderId}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {formatCurrency(tx.amount)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={tx.status} />
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {new Date(
                              tx.createdAt.seconds * 1000
                            ).toLocaleDateString("id-ID")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-muted-foreground">
                    Belum ada transaksi
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  isRevenue = false,
}: {
  title: string;
  value: string | number;
  icon: typeof Image;
  isRevenue?: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className="rounded-lg bg-muted p-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>
      <p className={`mt-2 text-2xl font-bold ${isRevenue ? "text-success" : ""}`}>
        {value}
      </p>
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
