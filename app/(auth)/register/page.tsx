import { AuthForm } from "@/components/auth-form";

export const metadata = {
  title: "Daftar | StreetFrame",
  description: "Buat akun StreetFrame untuk membeli dan mengunduh foto street photography berkualitas tinggi.",
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
