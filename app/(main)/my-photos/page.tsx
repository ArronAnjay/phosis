"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Download, Loader2, ImageIcon, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { type Photo } from "@/lib/firebase";
import { toast } from "sonner";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function MyPhotosPage() {
  const router = useRouter();
  const { user, userData, loading } = useAuth();

  const purchasedPhotoIds = userData?.purchasedPhotos || [];

  const { data: photosData, isLoading: photosLoading } = useSWR<{
    photos: Photo[];
  }>("/api/photos", fetcher);

  const allPhotos = photosData?.photos || [];
  const purchasedPhotos = allPhotos.filter((photo) =>
    purchasedPhotoIds.includes(photo.id)
  );

  // Redirect if not logged in
  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  const handleDownload = async (photo: Photo) => {
    try {
      const response = await fetch(`/api/download/${photo.id}`);
      if (!response.ok) {
        throw new Error("Download gagal");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${photo.title}.jpg`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("Download berhasil!");
    } catch {
      toast.error("Gagal mengunduh foto");
    }
  };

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
          <h1 className="text-3xl font-bold tracking-tight">Foto Saya</h1>
          <p className="mt-2 text-muted-foreground">
            Download foto yang sudah Anda beli
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {photosLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : purchasedPhotos.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center">
            <div className="rounded-full bg-muted p-4">
              <ImageIcon className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-medium">Belum ada foto</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Anda belum membeli foto apapun. Jelajahi galeri untuk menemukan
              foto yang Anda suka.
            </p>
            <Button className="mt-6" asChild>
              <Link href="/gallery">
                Jelajahi Galeri
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-muted-foreground">
              Anda memiliki {purchasedPhotos.length} foto
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {purchasedPhotos.map((photo) => (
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
                  </div>
                  <div className="p-4">
                    <h3 className="truncate font-medium">{photo.title}</h3>
                    <Button
                      className="mt-3 w-full"
                      size="sm"
                      onClick={() => handleDownload(photo)}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
