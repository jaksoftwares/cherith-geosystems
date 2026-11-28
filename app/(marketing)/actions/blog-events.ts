"use server";

import { z } from "zod";
import { supabase } from "@/lib/supabase";

const eventSchema = z.object({
  slug: z.string().min(1).max(160),
  event: z.enum(["view", "read", "share"]),
  channel: z.enum(["whatsapp", "facebook", "linkedin", "x", "email", "copy", "native"]).optional(),
  source: z.string().max(80).optional(),
  visitorId: z.string().max(64).optional(),
});

/**
 * Records a reader event on a blog post. Called from the public post page.
 * The database function does the real validation and de-duplication; this
 * never throws, because tracking must not break reading.
 */
export async function recordBlogEvent(input: z.input<typeof eventSchema>): Promise<void> {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return;
  const { slug, event, channel, source, visitorId } = parsed.data;

  const { error } = await supabase.rpc("record_blog_event", {
    p_slug: slug,
    p_event: event,
    p_channel: channel ?? null,
    p_source: source ?? null,
    p_visitor: visitorId ?? null,
  });
  if (error && process.env.NODE_ENV !== "production") {
    console.warn("record_blog_event failed:", error.message);
  }
}
