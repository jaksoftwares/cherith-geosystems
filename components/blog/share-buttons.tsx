"use client";

import { useEffect, useState } from "react";
import { Link as LinkIcon, Mail, Share2 } from "lucide-react";
import { SocialIcon, WhatsAppIcon } from "@/components/social-icons";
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
