"use client";

import { useAuth } from "@/lib/auth-context";
import { AlertTriangle, X, Copy, Check } from "lucide-react";
import { useState } from "react";

const envVars = [
  { key: "NEXT_PUBLIC_FIREBASE_API_KEY", description: "Firebase API Key" },
  { key: "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", description: "Firebase Auth Domain (e.g., your-app.firebaseapp.com)" },
  { key: "NEXT_PUBLIC_FIREBASE_PROJECT_ID", description: "Firebase Project ID" },
  { key: "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", description: "Firebase Storage Bucket (e.g., your-app.appspot.com)" },
  { key: "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID", description: "Firebase Messaging Sender ID" },
  { key: "NEXT_PUBLIC_FIREBASE_APP_ID", description: "Firebase App ID" },
  { key: "NEXT_PUBLIC_ADMIN_EMAIL", description: "Admin Email Address (for admin access)" },
  { key: "GOOGLE_SERVICE_ACCOUNT_KEY", description: "Google Service Account JSON (for Google Drive)" },
  { key: "GOOGLE_DRIVE_FOLDER_ID", description: "Google Drive Folder ID (containing photos)" },
  { key: "QRIS_API_KEY", description: "QRIS.pw API Key" },
  { key: "QRIS_MERCHANT_ID", description: "QRIS.pw Merchant ID" },
];

export function SetupBanner() {
  const { isConfigured } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (isConfigured || dismissed) return null;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-6 mb-8">
      <div className="flex items-start gap-4">
        <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-amber-500 text-lg">Setup Required</h3>
              <p className="text-foreground/70 mt-1">
                Untuk menggunakan website ini, kamu perlu mengatur environment variables berikut di Vercel/v0 Settings:
              </p>
            </div>
            <button
              onClick={() => setDismissed(true)}
              className="text-foreground/50 hover:text-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {envVars.map((env) => (
              <div
                key={env.key}
                className="flex items-center justify-between bg-background/50 rounded px-3 py-2 group"
              >
                <div>
                  <code className="text-sm text-amber-400 font-mono">{env.key}</code>
                  <p className="text-xs text-foreground/50 mt-0.5">{env.description}</p>
                </div>
                <button
                  onClick={() => copyToClipboard(env.key)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-foreground/50 hover:text-foreground"
                >
                  {copiedKey === env.key ? (
                    <Check className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 bg-background/50 rounded-lg">
            <h4 className="font-medium text-foreground mb-2">Setup Steps:</h4>
            <ol className="text-sm text-foreground/70 space-y-2 list-decimal list-inside">
              <li>Buat project di <a href="https://console.firebase.google.com" target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:underline">Firebase Console</a></li>
              <li>Enable Authentication dengan Email/Password</li>
              <li>Buat Firestore Database</li>
              <li>Copy konfigurasi Firebase ke environment variables</li>
              <li>Buat Service Account di Google Cloud Console untuk akses Google Drive</li>
              <li>Share folder Google Drive dengan email Service Account</li>
              <li>Daftar dan dapatkan API key dari <a href="https://qris.pw" target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:underline">QRIS.pw</a></li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
