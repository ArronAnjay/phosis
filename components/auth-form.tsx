"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginUser, registerUser } from "@/lib/firebase";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

const registerSchema = z
  .object({
    displayName: z.string().min(2, "Nama minimal 2 karakter"),
    email: z.string().email("Email tidak valid"),
    password: z.string().min(6, "Password minimal 6 karakter"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password tidak cocok",
    path: ["confirmPassword"],
  });

type LoginFormData = z.infer<typeof loginSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isLogin = mode === "login";

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const form = isLogin ? loginForm : registerForm;

  const onSubmit = async (data: LoginFormData | RegisterFormData) => {
    setIsLoading(true);
    try {
      if (isLogin) {
        const loginData = data as LoginFormData;
        await loginUser(loginData.email, loginData.password);
        toast.success("Berhasil masuk!");
        router.push("/gallery");
      } else {
        const registerData = data as RegisterFormData;
        await registerUser(
          registerData.email,
          registerData.password,
          registerData.displayName
        );
        toast.success("Berhasil mendaftar!");
        router.push("/gallery");
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Terjadi kesalahan";

      if (errorMessage.includes("auth/email-already-in-use")) {
        toast.error("Email sudah terdaftar");
      } else if (errorMessage.includes("auth/invalid-credential")) {
        toast.error("Email atau password salah");
      } else if (errorMessage.includes("auth/user-not-found")) {
        toast.error("Akun tidak ditemukan");
      } else if (errorMessage.includes("auth/wrong-password")) {
        toast.error("Password salah");
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <img src="/logo.png" alt="Phosis Logo" className="h-10 w-10 object-contain" />
            <span className="text-2xl font-bold">Phosis</span>
          </Link>
          <h1 className="mt-6 text-2xl font-bold tracking-tight">
            {isLogin ? "Masuk ke akun Anda" : "Buat akun baru"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isLogin ? (
              <>
                Belum punya akun?{" "}
                <Link
                  href="/register"
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Daftar sekarang
                </Link>
              </>
            ) : (
              <>
                Sudah punya akun?{" "}
                <Link
                  href="/login"
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Masuk
                </Link>
              </>
            )}
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6 rounded-xl border border-border bg-card p-6"
        >
          {!isLogin && (
            <div className="space-y-2">
              <Label htmlFor="displayName">Nama Lengkap</Label>
              <Input
                id="displayName"
                type="text"
                placeholder="John Doe"
                {...(registerForm.register as typeof form.register)(
                  "displayName"
                )}
                disabled={isLoading}
              />
              {registerForm.formState.errors.displayName && (
                <p className="text-sm text-destructive">
                  {registerForm.formState.errors.displayName.message}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="nama@email.com"
              {...form.register("email")}
              disabled={isLoading}
            />
            {form.formState.errors.email && (
              <p className="text-sm text-destructive">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Minimal 6 karakter"
                {...form.register("password")}
                disabled={isLoading}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {form.formState.errors.password && (
              <p className="text-sm text-destructive">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          {!isLogin && (
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Ulangi password"
                  {...(registerForm.register as typeof form.register)(
                    "confirmPassword"
                  )}
                  disabled={isLoading}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {registerForm.formState.errors.confirmPassword && (
                <p className="text-sm text-destructive">
                  {registerForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isLogin ? "Masuk..." : "Mendaftar..."}
              </>
            ) : isLogin ? (
              "Masuk"
            ) : (
              "Daftar"
            )}
          </Button>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          Dengan {isLogin ? "masuk" : "mendaftar"}, Anda menyetujui{" "}
          <Link href="#" className="underline underline-offset-4">
            Syarat & Ketentuan
          </Link>{" "}
          dan{" "}
          <Link href="#" className="underline underline-offset-4">
            Kebijakan Privasi
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
