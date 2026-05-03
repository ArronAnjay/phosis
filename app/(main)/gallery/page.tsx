"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { Search, SlidersHorizontal, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PhotoGrid } from "@/components/photo-card";
import { useAuth } from "@/lib/auth-context";
import { type Photo, type PricingSettings } from "@/lib/firebase";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function GalleryPage() {
  const { userData } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: photosData, isLoading: photosLoading } = useSWR<{
    photos: Photo[];
  }>("/api/photos", fetcher);

  const { data: pricingData } = useSWR<PricingSettings>(
    "/api/pricing",
    fetcher
  );

  const photos = photosData?.photos || [];
  const price = pricingData?.singlePhotoPrice || 25000;
  const purchasedPhotoIds = userData?.purchasedPhotos || [];

  // Filter photos based on search query
  const filteredPhotos = photos.filter(
    (photo) =>
      photo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      photo.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight">Galeri Foto</h1>
          <p className="mt-2 text-muted-foreground">
            
          </p>

          {/* Search & Filter */}
          <div className="mt-6 flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Cari foto..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" className="gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Filter
            </Button>
          </div>
        </div>
      </div>

      {/* Gallery Grid */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {photosLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Menampilkan {filteredPhotos.length} foto
              </p>
            </div>
            <PhotoGrid
              photos={filteredPhotos}
              price={price}
              purchasedPhotoIds={purchasedPhotoIds}
            />
          </>
        )}
      </div>
    </div>
  );
}
