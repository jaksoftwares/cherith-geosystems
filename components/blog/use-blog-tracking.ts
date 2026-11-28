"use client";

import { useCallback, useEffect, type RefObject } from "react";
import { recordBlogEvent } from "@/app/(marketing)/actions/blog-events";
import type { ShareChannel } from "@/components/blog/share-buttons";

const VISITOR_KEY = "cherith_visitor";

/** A random id for this browser, so unique readers can be counted. No personal data. */
function visitorId(): string | undefined {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return undefined; // storage blocked (private mode etc.)
  }
}

/** Where the reader came from: the utm_source of a shared link, else the referring site. */
function trafficSource(): string | undefined {
  const utm = new URLSearchParams(window.location.search).get("utm_source");
  if (utm) return utm.slice(0, 80);
  try {
    if (!document.referrer) return "direct";
    const host = new URL(document.referrer).hostname.replace(/^www\./, "");
    return host === window.location.hostname.replace(/^www\./, "") ? "internal" : host;
  } catch {
    return undefined;
  }
}

function isLikelyBot() {
  return typeof navigator !== "undefined" && (navigator.webdriver || /bot|crawl|spider|preview/i.test(navigator.userAgent));
}

/**
 * Records a view when the post opens and a "read" when the reader reaches the
 * end of the article. Returns trackShare for the share buttons.
 */
export function useBlogTracking(slug: string, endRef: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    if (!enabled || isLikelyBot()) return;
    const id = visitorId();
    const source = trafficSource();
    recordBlogEvent({ slug, event: "view", source, visitorId: id });

    const el = endRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let done = false;
    const observer = new IntersectionObserver((entries) => {
      if (!done && entries.some((e) => e.isIntersecting)) {
        done = true;
        recordBlogEvent({ slug, event: "read", source, visitorId: id });
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [slug, endRef, enabled]);

  const trackShare = useCallback(
    (channel: ShareChannel) => {
      if (!enabled || isLikelyBot()) return;
      recordBlogEvent({ slug, event: "share", channel, source: trafficSource(), visitorId: visitorId() });
    },
    [slug, enabled]
  );

  return { trackShare };
}
