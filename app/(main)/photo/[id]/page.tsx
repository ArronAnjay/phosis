"use client";

import { use } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import {
  ArrowLeft,
  ShoppingCart,
  Download,
  Check,
  Loader2,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useCartStore } from "@/lib/cart-store";
import { formatCurrency } from "@/lib/qris";
import { type Photo, type PricingSettings } from "@/lib/firebase";
import { toast } from "sonner";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function PhotoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, userData } = useAuth();
  const { addItem, removeItem, isInCart } = useCartStore();

  const { data: photoData, isLoading: photoLoading } = useSWR<{ photo: Photo }>(
    `/api/photos/${id}`,
    fetcher
  );

  const { data: pricingData } = useSWR<PricingSettings>(
    "/api/pricing",
    fetcher
  );

  const photo = photoData?.photo;
  const price = pricingData?.singlePhotoPrice || 25000;
  const isPurchased = userData?.purchasedPhotos?.includes(id) || false;
  const inCart = isInCart(id);

  // Convert old Google Drive URLs to proxy URLs
  const getProxyUrl = (url: string) => {
    if (!url) return "";
    // Check if it's an old Google Drive URL
    if (url.includes("drive.google.com/thumbnail") || url.includes("drive.google.com/uc")) {
      // Extract file ID from URL
      const match = url.match(/[?&]id=([^&]+)/);
      if (match) {
        return `/api/image/${match[1]}`;
      }
    }
    // Already a proxy URL or other URL
    return url;
  };

  const handleAddToCart = () => {
    if (!photo) return;

    if (inCart) {
      removeItem(id);
      toast.success("Dihapus dari keranjang");
    } else {
      addItem(photo);
      toast.success("Ditambahkan ke keranjang");
    }
  };

  const handleBuyNow = () => {
    if (!user) {
      toast.error("Silakan login terlebih dahulu");
      router.push("/login");
      return;
    }

    if (!photo) return;

    // Add to cart if not already
    if (!inCart) {
      addItem(photo);
    }

    router.push("/checkout");
  };

  const handleDownload = async () => {
    if (!photo) return;

    try {
      const response = await fetch(`/api/download/${id}`);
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

  if (photoLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!photo) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <h2 className="text-xl font-semibold">Foto tidak ditemukan</h2>
        <Button asChild className="mt-4">
          <Link href="/gallery">Kembali ke Galeri</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Back Button */}
      <div className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/gallery">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali ke Galeri
            </Link>
          </Button>
        </div>
      </div>

      {/* Photo Detail */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Image */}
          <div className="relative overflow-hidden rounded-xl border border-border bg-card">
            <div className="relative aspect-[4/3] w-full">
              <Image
                src={getProxyUrl(photo.thumbnailUrl)}
                alt={photo.title}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />

              {/* Watermark for non-purchased */}
              {!isPurchased && (
                <div className="watermark-overlay">
                  <span className="watermark-text">StreetFrame</span>
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col">
            <div className="flex-1">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {photo.title}
              </h1>

              {photo.description && (
                <p className="mt-4 text-muted-foreground">
                  {photo.description}
                </p>
              )}

              <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>
                  Ditambahkan:{" "}
                  {photo.createdAt
                    ? new Date(
                        photo.createdAt.seconds * 1000
                      ).toLocaleDateString("id-ID", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "-"}
                </span>
              </div>

              {/* Price */}
              <div className="mt-8 rounded-lg border border-border bg-card p-6">
                {isPurchased ? (
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/20">
                      <Check className="h-5 w-5 text-success" />
                    </div>
                    <div>
                      <p className="font-semibold text-success">
                        Anda sudah membeli foto ini
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Klik tombol di bawah untuk mengunduh
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">Harga</p>
                    <p className="mt-1 text-3xl font-bold">
                      {formatCurrency(price)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Termasuk lisensi komersial
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {isPurchased ? (
                <Button size="lg" className="flex-1" onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />
                  Download Foto
                </Button>
              ) : (
                <>
                  <Button
                    size="lg"
                    variant="outline"
                    className="flex-1"
                    onClick={handleAddToCart}
                  >
                    {inCart ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Di Keranjang
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        Tambah ke Keranjang
                      </>
                    )}
                  </Button>
                  <Button size="lg" className="flex-1" onClick={handleBuyNow}>
                    Beli Sekarang
                  </Button>
                </>
              )}
            </div>

            {/* Info */}
            {!isPurchased && (
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Setelah pembelian, Anda akan mendapat akses untuk mengunduh foto
                resolusi penuh tanpa watermark.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
