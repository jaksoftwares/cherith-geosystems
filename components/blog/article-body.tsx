import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import type { Element, ElementContent } from "hast";
import { FileDown } from "lucide-react";
import { isVideoFileUrl, parseVideoEmbed } from "@/lib/video-embed";

/**
 * Renders blog content. Used by the public post page and by the editor's
 * preview, so what an editor sees is what readers get.
 *
 * Beyond standard markdown (with tables via remark-gfm):
 *  - an image on its own line becomes a figure; its "title" is the caption:
 *      ![Beacon on site](https://…/beacon.jpg "A beacon after re-establishment")
 *  - the same syntax with a video file URL becomes a video player
 *  - a YouTube or Vimeo link on its own line becomes an embedded player
 *  - links to documents (PDF, Word, Excel) get a download style
 */
export const ARTICLE_PROSE =
  "prose prose-lg md:prose-xl prose-blue max-w-none prose-headings:font-cherith prose-headings:text-brand-blue prose-a:text-brand-red prose-img:rounded-2xl prose-figcaption:text-center";

function meaningfulChildren(node?: Element): ElementContent[] {
  return (node?.children ?? []).filter((c) => !(c.type === "text" && !c.value.trim()));
}

function textOf(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

function MediaFigure({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <figure className="my-8">
      {isVideoFileUrl(src) ? (
        <video src={src} controls preload="metadata" playsInline className="w-full rounded-2xl bg-black" aria-label={alt || caption || "Video"} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" className="w-full rounded-2xl" />
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function VideoEmbed({ src, title }: { src: string; title: string }) {
  return (
    <figure className="my-8">
      <div className="aspect-video overflow-hidden rounded-2xl bg-gray-900">
        <iframe
          src={src}
          title={title}
          className="h-full w-full"
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
      {title && title !== "Watch the video" && <figcaption>{title}</figcaption>}
    </figure>
  );
}

const isDocumentUrl = (href: string) => /\/raw\/upload\//.test(href) || /\.(pdf|docx?|xlsx?)(\?|$)/i.test(href);

const components: Components = {
  p({ node, children }) {
    const kids = meaningfulChildren(node);
    if (kids.length === 1 && kids[0].type === "element") {
      const only = kids[0];
      // Image or video on its own line
      if (only.tagName === "img") {
        const src = String(only.properties.src ?? "");
        return <MediaFigure src={src} alt={String(only.properties.alt ?? "")} caption={only.properties.title ? String(only.properties.title) : undefined} />;
      }
      // YouTube / Vimeo link on its own line
      if (only.tagName === "a") {
        const embed = parseVideoEmbed(String(only.properties.href ?? ""));
        if (embed) return <VideoEmbed src={embed.src} title={textOf(only)} />;
      }
    }
    return <p>{children}</p>;
  },
  img({ src, alt, title }) {
    // Inline images (inside a sentence) stay inline.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} title={title} loading="lazy" />;
  },
  a({ href = "", children }) {
    const external = /^https?:\/\//.test(href) && !href.includes("cherith.co.ke");
    if (isDocumentUrl(href)) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 no-underline">
          <FileDown className="inline h-4 w-4" />
          <span className="underline">{children}</span>
        </a>
      );
    }
    return external ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <a href={href}>{children}</a>
    );
  },
  table({ children }) {
    return (
      <div className="my-6 overflow-x-auto">
        <table>{children}</table>
      </div>
    );
  },
};

export function ArticleBody({ content, className }: { content: string; className?: string }) {
  return (
    <div className={className ?? ARTICLE_PROSE}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
