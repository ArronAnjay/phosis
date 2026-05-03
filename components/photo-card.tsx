"use client";

import Image from "next/image";
import Link from "next/link";
import { Download, Lock, Eye } from "lucide-react";
import { type Photo } from "@/lib/firebase";
import { formatCurrency } from "@/lib/qris";
import { cn } from "@/lib/utils";

interface PhotoCardProps {
  photo: Photo;
  price: number;
  isPurchased?: boolean;
  showWatermark?: boolean;
}

export function PhotoCard({
  photo,
  price,
  isPurchased = false,
  showWatermark = true,
}: PhotoCardProps) {
  // Convert old Google Drive URLs to proxy URLs
  const getProxyUrl = (url: string) => {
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

  const imageUrl = getProxyUrl(photo.thumbnailUrl);

  return (
    <Link href={`/photo/${photo.id}`} className="group block">
      <div className="photo-card relative overflow-hidden rounded-lg bg-card">
        {/* Image Container */}
        <div className="relative aspect-[4/3] w-full overflow-hidden">
          <Image
            src={imageUrl}
            alt={photo.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />

          {/* Watermark Overlay */}
          {showWatermark && !isPurchased && (
            <div className="watermark-overlay">
              <span className="watermark-text">StreetFrame</span>
            </div>
          )}

          {/* Hover Overlay */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="flex items-center gap-2 text-white">
              <Eye className="h-5 w-5" />
              <span className="text-sm font-medium">Lihat Detail</span>
            </div>
          </div>

          {/* Status Badge */}
          <div className="absolute right-3 top-3">
            {isPurchased ? (
              <span className="flex items-center gap-1 rounded-full bg-success px-2 py-1 text-xs font-medium text-success-foreground">
                <Download className="h-3 w-3" />
                Dibeli
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full bg-background/80 px-2 py-1 text-xs font-medium backdrop-blur-sm">
                <Lock className="h-3 w-3" />
                {formatCurrency(price)}
              </span>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          <h3 className="truncate text-sm font-medium text-foreground">
            {photo.title}
          </h3>
          {photo.description && (
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {photo.description}
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

interface PhotoGridProps {
  photos: Photo[];
  price: number;
  purchasedPhotoIds?: string[];
  showWatermark?: boolean;
  className?: string;
}

export function PhotoGrid({
  photos,
  price,
  purchasedPhotoIds = [],
  showWatermark = true,
  className,
}: PhotoGridProps) {
  if (photos.length === 0) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center rounded-lg border border-dashed border-border p-8 text-center">
        <div className="rounded-full bg-muted p-4">
          <Eye className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-medium">Belum ada foto</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Foto akan muncul di sini setelah ditambahkan.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        className
      )}
    >
      {photos.map((photo) => (
        <PhotoCard
          key={photo.id}
          photo={photo}
          price={price}
          isPurchased={purchasedPhotoIds.includes(photo.id)}
          showWatermark={showWatermark}
        />
      ))}
    </div>
  );
}
