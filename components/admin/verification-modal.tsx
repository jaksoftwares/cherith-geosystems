"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Mail, X } from "lucide-react";
import { resendVerificationEmail } from "@/app/auth/actions";
import { Button, iconButtonClass } from "@/components/admin/ui";

interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  email?: string;
}

/** Shown on sign-in when the account's email address hasn't been confirmed yet. */
export function VerificationModal({ isOpen, onClose, email }: VerificationModalProps) {
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<"idle" | "success" | "error">("idle");

  if (!isOpen) return null;

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    setResendStatus("idle");
    const result = await resendVerificationEmail(email);
    setResendStatus(result.error ? "error" : "success");
    setResending(false);
  };

  return (
    <div className="admin-theme fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="verify-title">
      <div className="absolute inset-0 bg-gray-900/40" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-card border border-gray-200 bg-white p-6 shadow-xl">
        <button type="button" onClick={onClose} className={iconButtonClass("default", "absolute right-3 top-3")} aria-label="Close">
          <X />
        </button>

        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue">
          <Mail className="h-5 w-5" />
        </div>
        <h2 id="verify-title" className="text-section-title text-gray-900">
          Confirm your email first
        </h2>
        <p className="mt-1 text-body text-gray-500">
          We sent a confirmation link to <span className="font-medium text-gray-900">{email || "your email"}</span>. Open it, then sign in again.
        </p>

        {resendStatus === "success" && (
          <p className="mt-4 flex items-center gap-2 text-caption text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> A new link is on its way.
          </p>
        )}
        {resendStatus === "error" && <p className="mt-4 text-caption text-brand-red">Couldn&apos;t resend the link. Try again in a minute.</p>}

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={handleResend} disabled={resending || !email}>
            {resending && <Loader2 className="animate-spin" />}
            Resend link
          </Button>
          <Button onClick={onClose}>OK</Button>
        </div>
      </div>
    </div>
  );
}
