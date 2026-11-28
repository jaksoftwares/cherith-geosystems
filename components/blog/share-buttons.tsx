"use client";

import { useEffect, useState } from "react";
import { Link as LinkIcon, Mail, Share2 } from "lucide-react";
import { SocialIcon } from "@/components/social-icons";
import { cn } from "@/lib/cn";

export type ShareChannel = "whatsapp" | "facebook" | "linkedin" | "x" | "email" | "copy" | "native";

/** The current page URL with UTM tags, so visits from a share are credited to that channel. */
function shareUrl(channel: ShareChannel) {
  const url = new URL(window.location.href);
  url.hash = "";
  ["utm_source", "utm_medium", "utm_campaign"].forEach((k) => url.searchParams.delete(k));
  url.searchParams.set("utm_source", channel === "copy" ? "link" : channel);
  url.searchParams.set("utm_medium", "social");
  url.searchParams.set("utm_campaign", "blog_share");
  return url.toString();
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.43 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.49-8.41" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24H16.17l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25H8.08l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z" />
    </svg>
  );
}

/**
 * Share buttons for a blog post. `onShared` fires with the channel so the page
 * can record it. Opening the share window happens in the click handler itself,
 * so pop-up blockers allow it.
 */
export function ShareButtons({
  title,
  text,
  onShared,
  layout = "column",
}: {
  title: string;
  text?: string;
  onShared: (channel: ShareChannel) => void;
  layout?: "column" | "row";
}) {
  const [canNativeShare, setCanNativeShare] = useState(false);
  useEffect(() => {
    // navigator.share only exists in the browser; checked after mount to avoid a hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const open = (channel: ShareChannel, buildHref: (url: string) => string) => {
    window.open(buildHref(shareUrl(channel)), "_blank", "noopener,noreferrer,width=640,height=560");
    onShared(channel);
  };

  const buttons: { channel: ShareChannel; label: string; icon: React.ReactNode; hover: string; onClick: () => void }[] = [
    {
      channel: "whatsapp",
      label: "Share on WhatsApp",
      icon: <WhatsAppIcon className="h-5 w-5" />,
      hover: "hover:bg-[#25D366] hover:border-[#25D366]",
      onClick: () => open("whatsapp", (u) => `https://wa.me/?text=${encodeURIComponent(`${title} ${u}`)}`),
    },
    {
      channel: "facebook",
      label: "Share on Facebook",
      icon: <SocialIcon network="facebook" className="h-5 w-5" />,
      hover: "hover:bg-[#1877F2] hover:border-[#1877F2]",
      onClick: () => open("facebook", (u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`),
    },
    {
      channel: "linkedin",
      label: "Share on LinkedIn",
      icon: <SocialIcon network="linkedin" className="h-5 w-5" />,
      hover: "hover:bg-[#0A66C2] hover:border-[#0A66C2]",
      onClick: () => open("linkedin", (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`),
    },
    {
      channel: "x",
      label: "Share on X",
      icon: <XIcon className="h-5 w-5" />,
      hover: "hover:bg-black hover:border-black",
      onClick: () => open("x", (u) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(title)}`),
    },
    {
      channel: "email",
      label: "Share by email",
      icon: <Mail className="h-5 w-5" />,
      hover: "hover:bg-brand-blue hover:border-brand-blue",
      onClick: () => {
        window.location.assign(`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text ? `${text}\n\n` : ""}${shareUrl("email")}`)}`);
        onShared("email");
      },
    },
    {
      channel: "copy",
      label: "Copy link",
      icon: <LinkIcon className="h-5 w-5" />,
      hover: "hover:bg-brand-blue hover:border-brand-blue",
      onClick: async () => {
        try {
          await navigator.clipboard.writeText(shareUrl("copy"));
          onShared("copy");
        } catch {
          /* clipboard blocked; nothing to record */
        }
      },
    },
  ];

  if (canNativeShare) {
    buttons.push({
      channel: "native",
      label: "More ways to share",
      icon: <Share2 className="h-5 w-5" />,
      hover: "hover:bg-brand-red hover:border-brand-red",
      onClick: async () => {
        try {
          await navigator.share({ title, text, url: shareUrl("native") });
          onShared("native");
        } catch {
          /* cancelled */
        }
      },
    });
  }

  return (
    <div className={cn("flex gap-3", layout === "column" ? "flex-col" : "flex-wrap")}>
      {buttons.map((b) => (
        <button
          key={b.channel}
          type="button"
          onClick={b.onClick}
          title={b.label}
          aria-label={b.label}
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition-colors hover:text-white",
            b.hover
          )}
        >
          {b.icon}
        </button>
      ))}
    </div>
  );
}
