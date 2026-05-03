"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
import { Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type PricingSettings } from "@/lib/firebase";
import { formatCurrency } from "@/lib/qris";
import { toast } from "sonner";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function AdminSettingsPage() {
  const [price, setPrice] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const { data: pricingData, mutate } = useSWR<PricingSettings>(
    "/api/pricing",
    fetcher
  );

  useEffect(() => {
    if (pricingData) {
      setPrice(pricingData.singlePhotoPrice.toString());
    }
  }, [pricingData]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          singlePhotoPrice: parseInt(price),
          currency: "IDR",
        }),
      });

      if (res.ok) {
        toast.success("Pengaturan berhasil disimpan");
        mutate();
      } else {
        toast.error("Gagal menyimpan pengaturan");
      }
    } catch {
      toast.error("Terjadi kesalahan");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="px-8 py-6">
          <h1 className="text-2xl font-bold">Pengaturan</h1>
          <p className="text-muted-foreground">
            Konfigurasi harga dan pengaturan lainnya
          </p>
        </div>
      </div>

      <div className="p-8">
        <div className="max-w-xl space-y-8">
          {/* Pricing Settings */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Harga Foto</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Atur harga per foto untuk pembelian satuan
            </p>

            <div className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="price">Harga per Foto (Rp)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="1000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="25000"
                />
                <p className="text-sm text-muted-foreground">
                  Preview: {formatCurrency(parseInt(price) || 0)}
                </p>
              </div>

              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Simpan Perubahan
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Google Drive Settings */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Google Drive</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Konfigurasi koneksi ke Google Drive
            </p>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex justify-between rounded-lg bg-muted p-3">
                <span className="text-muted-foreground">Service Account</span>
                <span className="font-mono">
                  {process.env.NEXT_PUBLIC_GOOGLE_SERVICE_ACCOUNT_EMAIL
                    ? "Configured"
                    : "Not configured"}
                </span>
              </div>
              <div className="flex justify-between rounded-lg bg-muted p-3">
                <span className="text-muted-foreground">Folder ID</span>
                <span className="font-mono">
                  {process.env.NEXT_PUBLIC_GOOGLE_DRIVE_FOLDER_ID
                    ? "Configured"
                    : "Not configured"}
                </span>
              </div>
            </div>
          </div>

          {/* QRIS Settings */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">QRIS.pw</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Konfigurasi pembayaran QRIS
            </p>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex justify-between rounded-lg bg-muted p-3">
                <span className="text-muted-foreground">API Key</span>
                <span className="font-mono">
                  {process.env.QRIS_API_KEY ? "Configured" : "Not configured"}
                </span>
              </div>
              <div className="flex justify-between rounded-lg bg-muted p-3">
                <span className="text-muted-foreground">Webhook Secret</span>
                <span className="font-mono">
                  {process.env.QRIS_WEBHOOK_SECRET
                    ? "Configured"
                    : "Not configured"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
