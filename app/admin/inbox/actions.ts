"use server";

import { getAdmin, NOT_AUTHORISED } from "@/lib/auth/require-admin";
import { revalidatePath } from "next/cache";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const fromEmail = process.env.NEXT_PUBLIC_SITE_EMAIL || "info@cherith.co.ke";

export type MessageType = "General Inquiry" | "Survey Request" | "Quote Request" | "Consultation";

export interface MessageReply {
  id: string;
  message_id: string;
  message_type: string;
  reply_text: string;
  sent_to: string;
  sent_at: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getTableName(type: MessageType): string {
  switch (type) {
    case "General Inquiry": return "contacts";
    case "Survey Request": return "survey_requests";
    case "Quote Request": return "quote_requests";
    case "Consultation": return "consultations";
  }
}

export async function deleteLead(id: string, type: MessageType) {
  const admin = await getAdmin();
  if (!admin) return { error: NOT_AUTHORISED };
  const { supabase } = admin;
  const table = getTableName(type);

  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) {
    console.error(`Failed to delete lead from ${table}:`, error);
    return { error: error.message };
  }

  revalidatePath("/admin/inbox");
  return { success: true };
}

const LEAD_STATUSES = ["New", "Processing", "Resolved"];

/** Marks a lead read (when an admin opens it) or unread again. Doesn't touch the workflow status. */
export async function markLeadRead(id: string, type: MessageType, read: boolean) {
  const admin = await getAdmin();
  if (!admin) return { error: NOT_AUTHORISED };
  const table = getTableName(type);

  let query = admin.supabase.from(table).update({ read_at: read ? new Date().toISOString() : null }).eq("id", id);
  // Keep the first time it was read.
  if (read) query = query.is("read_at", null);
  const { error } = await query;
  if (error) {
    console.error(`Failed to update read state in ${table}:`, error);
    return { error: error.message };
  }

  // The layout shows the unread count in the sidebar.
  revalidatePath("/admin", "layout");
  return { success: true };
}

export async function updateLeadStatus(id: string, type: MessageType, newStatus: string) {
  const admin = await getAdmin();
  if (!admin) return { error: NOT_AUTHORISED };
  if (!LEAD_STATUSES.includes(newStatus)) return { error: "Unknown status." };
  const { supabase } = admin;
  const table = getTableName(type);

  const { error } = await supabase.from(table).update({ status: newStatus }).eq("id", id);
  if (error) {
    console.error(`Failed to update lead status in ${table}:`, error);
    return { error: error.message };
  }

  revalidatePath("/admin/inbox");
  return { success: true };
}

export async function getMessageReplies(messageId: string): Promise<{ replies: MessageReply[] | null; error?: string }> {
  const admin = await getAdmin();
  if (!admin) return { replies: null, error: NOT_AUTHORISED };
  const { supabase } = admin;
  const { data, error } = await supabase
    .from("message_replies")
    .select("*")
    .eq("message_id", messageId)
    .order("sent_at", { ascending: true });

  if (error) {
    console.error("Failed to fetch replies:", error);
    return { replies: null, error: error.message };
  }

  return { replies: data };
}

export async function replyToLead(id: string, email: string, message: string, type: MessageType) {
  const admin = await getAdmin();
  if (!admin) return { error: NOT_AUTHORISED };
  const { supabase } = admin;

  if (!process.env.RESEND_API_KEY) {
    return { error: "Email isn't configured: RESEND_API_KEY is missing on the server." };
  }

  const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");

  try {
    // 1. Send the email via Resend (it returns { error } rather than throwing)
    const { error: sendError } = await resend.emails.send({
      from: `Cherith GeoSystems <${fromEmail}>`,
      to: email,
      subject: `Response to your Cherith GeoSystems ${type}`,
      html: `
        <div style="font-family: 'Helvetica Neue', sans-serif; color: #1a1a2e; max-width: 560px; margin: 0 auto;">
          <div style="background: #002147; padding: 24px 32px; border-radius: 12px 12px 0 0;">
            <h2 style="color: #fff; font-size: 20px; margin: 0;">Cherith GeoSystems</h2>
            <p style="color: rgba(255,255,255,0.6); font-size: 12px; margin: 4px 0 0 0; text-transform: uppercase; letter-spacing: 2px;">Response to your inquiry</p>
          </div>
          <div style="padding: 32px; background: #f9fafb; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
            <p style="font-size: 15px; line-height: 1.8; color: #374151;">${safeMessage}</p>
            <hr style="margin: 28px 0; border: none; border-top: 1px solid #e5e7eb;" />
            <p style="font-size: 11px; color: #9ca3af;">
              <strong style="color: #6b7280;">Cherith GeoSystems</strong><br/>
              Olympic House, Nairobi, Kenya<br/>
              ${fromEmail}
            </p>
          </div>
        </div>
      `,
    });

    if (sendError) {
      console.error("Resend rejected the reply:", sendError);
      return { error: `Email not sent: ${sendError.message}` };
    }

    // 2. Persist the reply to the database
    const { error: insertError } = await supabase
      .from("message_replies")
      .insert({
        message_id: id,
        message_type: type,
        reply_text: message,
        sent_to: email,
      });

    if (insertError) {
      console.error("Reply sent but failed to persist to DB:", insertError);
      // Don't fail the whole action - email was sent. Just log the db error.
    }

    // 3. Mark the lead as resolved
    return await updateLeadStatus(id, type, "Resolved");
  } catch (error) {
    console.error("Failed to send reply email:", error);
    return { error: "Failed to send email. Please check your Resend API configuration." };
  }
}
