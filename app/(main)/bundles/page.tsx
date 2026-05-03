"use client";

import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Package, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { formatCurrency } from "@/lib/qris";
import { type Bundle, type PricingSettings } from "@/lib/firebase";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function BundlesPage() {
  const router = useRouter();
  const { user } = useAuth();

  const { data: bundlesData, isLoading: bundlesLoading } = useSWR<{
    bundles: Bundle[];
  }>("/api/bundles", fetcher);

  const { data: pricingData } = useSWR<PricingSettings>(
    "/api/pricing",
    fetcher
  );

  const bundles = bundlesData?.bundles || [];
  const singlePrice = pricingData?.singlePhotoPrice || 25000;

  const handleBuyBundle = (bundle: Bundle) => {
    if (!user) {
      toast.error("Silakan login terlebih dahulu");
      router.push("/login");
      return;
    }

    // Navigate to checkout with bundle
    router.push(`/checkout?bundle=${bundle.id}`);
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight">Paket Bundle</h1>
          <p className="mt-2 text-muted-foreground">
            Hemat lebih banyak dengan membeli paket foto
          </p>
        </div>
      </div>

      {/* Bundles Grid */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {bundlesLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : bundles.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-lg border border-dashed border-border p-8 text-center">
            <div className="rounded-full bg-muted p-4">
              <Package className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-medium">Belum ada bundle</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Bundle akan tersedia segera.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {bundles.map((bundle, index) => {
              const normalPrice = singlePrice * bundle.photoCount;
              const discountAmount = (normalPrice * bundle.discount) / 100;
              const finalPrice = normalPrice - discountAmount;
              const isPopular = index === 1; // Mark middle bundle as popular

              return (
                <div
                  key={bundle.id}
                  className={cn(
                    "relative flex flex-col rounded-xl border bg-card p-6 transition-colors",
                    isPopular
                      ? "border-accent shadow-lg shadow-accent/10"
                      : "border-border hover:border-accent/50"
                  )}
                >
                  {isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                        Paling Populer
                      </span>
                    </div>
                  )}

                  <div className="mb-4 flex items-center gap-3">
                    <div
                      className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-lg",
                        isPopular ? "bg-accent/20" : "bg-muted"
                      )}
                    >
                      <Package
                        className={cn(
                          "h-6 w-6",
                          isPopular ? "text-accent" : "text-muted-foreground"
                        )}
                      />
                    </div>
                    <div>
                      <h3 className="font-semibold">{bundle.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {bundle.photoCount} foto
                      </p>
                    </div>
                  </div>

                  <div className="mb-6">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold">
                        {formatCurrency(finalPrice)}
                      </span>
                      {bundle.discount > 0 && (
                        <span className="text-sm text-muted-foreground line-through">
                          {formatCurrency(normalPrice)}
                        </span>
                      )}
                    </div>
                    {bundle.discount > 0 && (
                      <p className="mt-1 text-sm text-success">
                        Hemat {bundle.discount}%
                      </p>
                    )}
                    <p className="mt-2 text-xs text-muted-foreground">
                      {formatCurrency(Math.round(finalPrice / bundle.photoCount))}
                      /foto
                    </p>
                  </div>

                  <ul className="mb-6 flex-1 space-y-2">
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-success" />
                      <span>{bundle.photoCount} foto pilihan bebas</span>
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-success" />
                      <span>Resolusi penuh tanpa watermark</span>
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-success" />
                      <span>Lisensi komersial</span>
                    </li>
                    <li className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-success" />
                      <span>Download unlimited</span>
                    </li>
                  </ul>

                  <Button
                    onClick={() => handleBuyBundle(bundle)}
                    variant={isPopular ? "default" : "outline"}
                    className="w-full"
                  >
                    Pilih Paket
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        {/* Single Photo Option */}
        <div className="mt-12 rounded-xl border border-border bg-card p-6 text-center">
          <h3 className="text-lg font-semibold">Hanya Butuh 1 Foto?</h3>
          <p className="mt-2 text-muted-foreground">
            Beli foto satuan dengan harga {formatCurrency(singlePrice)}/foto
          </p>
          <Button variant="outline" className="mt-4" asChild>
            <a href="/gallery">Jelajahi Galeri</a>
          </Button>
        </div>
      </div>
    </div>
  );
}
