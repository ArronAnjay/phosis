"use client";

import { useState } from "react";
import useSWR from "swr";
import { Plus, RefreshCw, Loader2, Package, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { type Bundle } from "@/lib/firebase";
import { formatCurrency } from "@/lib/qris";
import { toast } from "sonner";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

export default function AdminBundlesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<Bundle | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    data: bundlesData,
    isLoading,
    mutate,
  } = useSWR<{ bundles: Bundle[] }>("/api/admin/bundles", fetcher);

  const bundles = bundlesData?.bundles || [];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      photoCount: parseInt(formData.get("photoCount") as string),
      price: parseInt(formData.get("price") as string),
      discount: parseInt(formData.get("discount") as string) || 0,
      isActive: true,
    };

    try {
      const url = editingBundle
        ? `/api/admin/bundles/${editingBundle.id}`
        : "/api/admin/bundles";
      const method = editingBundle ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        toast.success(
          editingBundle ? "Bundle berhasil diperbarui" : "Bundle berhasil dibuat"
        );
        setIsDialogOpen(false);
        setEditingBundle(null);
        mutate();
      } else {
        toast.error("Gagal menyimpan bundle");
      }
    } catch {
      toast.error("Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (bundleId: string) => {
    if (!confirm("Yakin ingin menghapus bundle ini?")) return;

    try {
      const res = await fetch(`/api/admin/bundles/${bundleId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Bundle berhasil dihapus");
        mutate();
      } else {
        toast.error("Gagal menghapus bundle");
      }
    } catch {
      toast.error("Terjadi kesalahan");
    }
  };

  const handleToggleActive = async (bundleId: string, isActive: boolean) => {
    try {
      const res = await fetch(`/api/admin/bundles/${bundleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });

      if (res.ok) {
        toast.success(isActive ? "Bundle diaktifkan" : "Bundle dinonaktifkan");
        mutate();
      } else {
        toast.error("Gagal mengubah status bundle");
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
            <h1 className="text-2xl font-bold">Kelola Bundle</h1>
            <p className="text-muted-foreground">Buat dan kelola paket bundle</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => mutate()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={() => {
                    setEditingBundle(null);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah Bundle
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {editingBundle ? "Edit Bundle" : "Tambah Bundle Baru"}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nama Bundle</Label>
                    <Input
                      id="name"
                      name="name"
                      placeholder="contoh: Starter Pack"
                      defaultValue={editingBundle?.name}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="photoCount">Jumlah Foto</Label>
                    <Input
                      id="photoCount"
                      name="photoCount"
                      type="number"
                      min="1"
                      placeholder="contoh: 5"
                      defaultValue={editingBundle?.photoCount}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="price">Harga (Rp)</Label>
                    <Input
                      id="price"
                      name="price"
                      type="number"
                      min="0"
                      step="1000"
                      placeholder="contoh: 100000"
                      defaultValue={editingBundle?.price}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="discount">Diskon (%)</Label>
                    <Input
                      id="discount"
                      name="discount"
                      type="number"
                      min="0"
                      max="100"
                      placeholder="contoh: 20"
                      defaultValue={editingBundle?.discount || 0}
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Menyimpan...
                        </>
                      ) : (
                        "Simpan"
                      )}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="p-8">
        {isLoading ? (
          <div className="flex min-h-[400px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : bundles.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-8 text-center">
            <Package className="h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-medium">Belum ada bundle</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Buat bundle pertama Anda
            </p>
            <Button className="mt-4" onClick={() => setIsDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Tambah Bundle
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {bundles.map((bundle) => (
              <div
                key={bundle.id}
                className="rounded-xl border border-border bg-card p-6"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{bundle.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {bundle.photoCount} foto
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditingBundle(bundle);
                        setIsDialogOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(bundle.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-2xl font-bold">
                    {formatCurrency(bundle.price)}
                  </p>
                  {bundle.discount > 0 && (
                    <p className="text-sm text-success">
                      Diskon {bundle.discount}%
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={bundle.isActive}
                      onCheckedChange={(checked) =>
                        handleToggleActive(bundle.id, checked)
                      }
                    />
                    <span className="text-sm text-muted-foreground">
                      {bundle.isActive ? "Aktif" : "Nonaktif"}
                    </span>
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
