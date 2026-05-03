"use client";

import { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import {
  ArrowLeft,
  Trash2,
  Loader2,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useCartStore } from "@/lib/cart-store";
import { formatCurrency } from "@/lib/qris";
import { type PricingSettings, type Bundle } from "@/lib/firebase";
import { toast } from "sonner";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bundleId = searchParams.get("bundle");

  const { user, userData } = useAuth();
  const { items, removeItem } = useCartStore();

  const [isRedirecting, setIsRedirecting] = useState(false);

  const { data: pricingData } = useSWR<PricingSettings>(
    "/api/pricing",
    fetcher
  );

  const { data: bundlesData } = useSWR<{ bundles: Bundle[] }>(
    "/api/bundles",
    fetcher
  );

  const singlePrice = pricingData?.singlePhotoPrice || 25000;
  const selectedBundle = bundlesData?.bundles?.find((b) => b.id === bundleId);

  // Calculate total
  let total = 0;
  let itemCount = 0;
  let discount = 0;

  if (selectedBundle) {
    const normalPrice = singlePrice * selectedBundle.photoCount;
    discount = (normalPrice * selectedBundle.discount) / 100;
    total = normalPrice - discount;
    itemCount = selectedBundle.photoCount;
  } else {
    total = items.length * singlePrice;
    itemCount = items.length;
  }

  // Redirect if not logged in
  useEffect(() => {
    if (!user) {
      router.push("/login");
    }
  }, [user, router]);

  // Handle WhatsApp redirect
  const handleWhatsAppCheckout = () => {
    if (!user || !userData) {
      toast.error("Silakan login terlebih dahulu");
      return;
    }

    if (!selectedBundle && items.length === 0) {
      toast.error("Keranjang kosong");
      return;
    }

    setIsRedirecting(true);

    // Build photo names list
    let photoNames: string;
    if (selectedBundle) {
      photoNames = `Paket ${selectedBundle.name} (${selectedBundle.photoCount} foto)`;
    } else {
      photoNames = items.map((item) => item.photo.title).join(", ");
    }

    // Build WhatsApp message
    const message = `Kak saya mau beli foto yang:\n\n${photoNames}\n\nTotal: ${formatCurrency(total)}\n\nNama: ${userData.displayName || userData.email}\nEmail: ${userData.email}`;

    // Get WhatsApp number from env
    const waNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890";
    
    // Create WhatsApp URL
    const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;

    // Open WhatsApp
    window.open(waUrl, "_blank");
    
    setIsRedirecting(false);
    toast.success("Membuka WhatsApp...");
  };

  if (!user) {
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
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href={selectedBundle ? "/bundles" : "/gallery"}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali
            </Link>
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold">Checkout</h1>

        {/* Order Summary */}
        <div className="mt-8 space-y-4">
          {selectedBundle ? (
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">{selectedBundle.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedBundle.photoCount} foto pilihan bebas
                  </p>
                </div>
                <p className="font-semibold">{formatCurrency(total)}</p>
              </div>
              {discount > 0 && (
                <p className="mt-2 text-sm text-success">
                  Hemat {formatCurrency(discount)} ({selectedBundle.discount}%)
                </p>
              )}
            </div>
          ) : (
            <>
              {items.map((item) => (
                <div
                  key={item.photo.id}
                  className="flex items-center gap-4 rounded-xl border border-border bg-card p-4"
                >
                  <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg">
                    <Image
                      src={item.photo.thumbnailUrl}
                      alt={item.photo.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium">{item.photo.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {formatCurrency(singlePrice)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(item.photo.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Empty State */}
        {!selectedBundle && items.length === 0 && (
          <div className="mt-8 rounded-xl border border-dashed border-border p-8 text-center">
            <p className="text-muted-foreground">Keranjang kosong</p>
            <Button className="mt-4" asChild>
              <Link href="/gallery">Lihat Galeri</Link>
            </Button>
          </div>
        )}

        {/* Total */}
        {(selectedBundle || items.length > 0) && (
          <>
            <div className="mt-8 rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Subtotal ({itemCount} foto)
                </span>
                <span>
                  {formatCurrency(
                    selectedBundle
                      ? singlePrice * selectedBundle.photoCount
                      : total
                  )}
                </span>
              </div>
              {discount > 0 && (
                <div className="mt-2 flex items-center justify-between text-success">
                  <span>Diskon Bundle</span>
                  <span>-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                <span className="text-lg font-semibold">Total</span>
                <span className="text-2xl font-bold">
                  {formatCurrency(total)}
                </span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="mt-8">
              <h2 className="font-semibold">Metode Pembayaran</h2>
              <div className="mt-4 rounded-xl border-2 border-green-500 bg-green-500/5 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/20">
                    <MessageCircle className="h-5 w-5 text-green-500" />
                  </div>
                  <div>
                    <p className="font-medium">WhatsApp</p>
                    <p className="text-sm text-muted-foreground">
                      Pesan langsung ke admin untuk konfirmasi pembayaran
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Pay Button */}
            <Button
              className="mt-8 w-full bg-green-600 hover:bg-green-700"
              size="lg"
              onClick={handleWhatsAppCheckout}
              disabled={isRedirecting}
            >
              {isRedirecting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Membuka WhatsApp...
                </>
              ) : (
                <>
                  <MessageCircle className="mr-2 h-4 w-4" />
                  Pesan via WhatsApp
                </>
              )}
            </Button>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              Klik tombol di atas untuk menghubungi admin dan konfirmasi pembelian
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
