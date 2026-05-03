"use client";

import { useState } from "react";
import Image from "next/image";
import useSWR from "swr";
import {
  RefreshCw,
  Loader2,
  Cloud,
  Check,
  X,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { type Photo } from "@/lib/firebase";
import { toast } from "sonner";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function AdminPhotosPage() {
  const [isSyncing, setIsSyncing] = useState(false);

  const {
    data: photosData,
    isLoading,
    mutate,
  } = useSWR<{ photos: Photo[] }>("/api/admin/photos", fetcher);

  const photos = photosData?.photos || [];

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/google-drive/sync", { method: "POST" });
      const data = await res.json();

      if (data.success) {
        toast.success(`Berhasil sync ${data.count} foto dari Google Drive`);
        mutate();
      } else {
        toast.error(data.message || "Gagal sync foto");
      }
    } catch {
      toast.error("Terjadi kesalahan saat sync");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleToggleActive = async (photoId: string, isActive: boolean) => {
    try {
      const res = await fetch(`/api/admin/photos/${photoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });

      if (res.ok) {
        toast.success(isActive ? "Foto diaktifkan" : "Foto dinonaktifkan");
        mutate();
      } else {
        toast.error("Gagal mengubah status foto");
      }
    } catch {
      toast.error("Terjadi kesalahan");
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="flex items-center justify-between px-8 py-6">
          <div>
            <h1 className="text-2xl font-bold">Kelola Foto</h1>
            <p className="text-muted-foreground">
              Sync dan kelola foto dari Google Drive
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => mutate()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button onClick={handleSync} disabled={isSyncing}>
              {isSyncing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <Cloud className="mr-2 h-4 w-4" />
                  Sync dari Google Drive
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="p-8">
        {/* Instructions */}
        <div className="mb-8 rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold">Cara Menambahkan Foto</h2>
          <ol className="mt-4 list-inside list-decimal space-y-2 text-sm text-muted-foreground">
            <li>
              Upload foto ke folder Google Drive yang sudah dikonfigurasi
            </li>
            <li>
              Pastikan folder tersebut sudah di-share ke Service Account email
            </li>
            <li>
              Klik tombol &quot;Sync dari Google Drive&quot; di atas untuk mengambil foto
              baru
            </li>
            <li>Foto akan otomatis muncul di galeri website</li>
          </ol>
        </div>

        {isLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : photos.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center">
            <Cloud className="h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">Belum ada foto</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Sync foto dari Google Drive untuk memulai
            </p>
            <Button className="mt-4" onClick={handleSync} disabled={isSyncing}>
              <Cloud className="mr-2 h-4 w-4" />
              Sync Sekarang
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="relative aspect-[4/3]">
                  <Image
                    src={photo.thumbnailUrl}
                    alt={photo.title}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute right-2 top-2">
                    {photo.isActive ? (
                      <span className="flex items-center gap-1 rounded-full bg-success/20 px-2 py-1 text-xs font-medium text-success">
                        <Check className="h-3 w-3" />
                        Aktif
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                        <X className="h-3 w-3" />
                        Nonaktif
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="truncate font-medium">{photo.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {photo.description || "Tidak ada deskripsi"}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={photo.isActive}
                        onCheckedChange={(checked) =>
                          handleToggleActive(photo.id, checked)
                        }
                      />
                      <span className="text-sm text-muted-foreground">
                        {photo.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <a
                        href={`https://drive.google.com/file/d/${photo.driveFileId}/view`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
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
