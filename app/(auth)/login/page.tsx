import { AuthForm } from "@/components/auth-form";

export const metadata = {
  title: "Masuk | StreetFrame",
  description: "Masuk ke akun StreetFrame Anda untuk membeli dan mengunduh foto street photography.",
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
