import { MessageType } from "./actions";

export interface NormalizedMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  type: MessageType;
  /** Workflow status chosen by the admin: New, Processing or Resolved. */
  status: string;
  created_at: string;
  /** When an admin first opened it; null means unread. */
  read_at: string | null;

  // Normalized detail fields depending on the type
  message?: string;       // General Inquiry
  location?: string;      // Survey Request
  survey_type?: string;   // Survey Request
  service?: string;       // Quote Request
  details?: string;       // Survey / Quote Request
  topic?: string;         // Consultation
  description?: string;   // Consultation
}
