"use client";

import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/social-icons";

/**
 * Floating "Chat on WhatsApp" button, bottom-right on every public page.
 * The label shows on wider screens; on phones it's a round icon so it
 * doesn't cover content. It fades in after a moment so it doesn't compete
 * with the page loading.
 */
export function WhatsAppButton({ href }: { href: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 800);
    return () => clearTimeout(t);
  }, []);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Cherith GeoSystems on WhatsApp"
      className={[
        "group fixed z-40 flex items-center gap-2 rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20",
        "right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] h-14 w-14 justify-center sm:right-6 sm:bottom-6 sm:w-auto sm:px-5",
        "transition-all duration-300 hover:bg-[#1ebe5b] hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      ].join(" ")}
    >
      <WhatsAppIcon className="h-7 w-7 sm:h-6 sm:w-6" />
      <span className="hidden text-sm font-semibold sm:inline">Chat with us</span>
    </a>
  );
}
