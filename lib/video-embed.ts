/** Recognises YouTube and Vimeo links and returns a privacy-friendly embed URL. */
export function parseVideoEmbed(raw: string): { provider: "youtube" | "vimeo"; id: string; src: string } | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");

  let youtubeId: string | null = null;
  if (host === "youtu.be") youtubeId = url.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") youtubeId = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(embed|shorts|live)\/([^/?#]+)/);
      if (m) youtubeId = m[2];
    }
  }
  if (youtubeId && /^[\w-]{6,20}$/.test(youtubeId)) {
    return { provider: "youtube", id: youtubeId, src: `https://www.youtube-nocookie.com/embed/${youtubeId}` };
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = url.pathname.match(/(\d{6,12})/);
    if (m) return { provider: "vimeo", id: m[1], src: `https://player.vimeo.com/video/${m[1]}?dnt=1` };
  }
  return null;
}

/** True for links to video files (Cloudinary video uploads or common extensions). */
export function isVideoFileUrl(src: string): boolean {
  return /\/video\/upload\//.test(src) || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src);
}
