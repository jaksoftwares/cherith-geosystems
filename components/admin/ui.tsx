/**
 * Shared admin UI primitives. Every admin screen should be built from these
 * instead of hand-written class strings, so type, spacing and colour stay consistent.
 *
 * Type scale (see app/globals.css): text-page-title, text-section-title, text-body,
 * text-label, text-caption, text-overline. Radius: rounded-control, rounded-card.
 */
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/cn";

/* ───────────────────────────── Buttons ───────────────────────────── */

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
type ButtonSize = "sm" | "md";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap transition-colors " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/30 focus-visible:ring-offset-1 " +
  "disabled:pointer-events-none disabled:opacity-50";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-brand-blue text-white hover:bg-brand-blue/90",
  secondary: "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
  danger: "bg-brand-red text-white hover:bg-brand-red/90",
  ghost: "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-caption [&_svg]:h-3.5 [&_svg]:w-3.5",
  md: "h-9 px-4 text-label [&_svg]:h-4 [&_svg]:w-4",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], className);
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

type ButtonLinkProps = React.ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function ButtonLink({ variant = "primary", size = "md", className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/** Square icon-only button. Always pass an aria-label. */
export function iconButtonClass(tone: "default" | "danger" = "default", className?: string) {
  return cn(
    "inline-flex h-8 w-8 items-center justify-center rounded-control text-gray-500 transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/30 disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4",
    tone === "danger" ? "hover:bg-red-50 hover:text-brand-red" : "hover:bg-gray-100 hover:text-gray-900",
    className
  );
}

/* ─────────────────────────── Page structure ─────────────────────────── */

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 space-y-3">
      {back && (
        <Link
          href={back.href}
          className="inline-flex items-center gap-1.5 text-caption font-medium text-gray-500 hover:text-brand-blue"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-cherith text-page-title text-gray-900">{title}</h1>
          {description && <p className="mt-1 text-body text-gray-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-card border border-gray-200 bg-white shadow-card", className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="text-section-title text-gray-900">{title}</h2>}
            {description && <p className="mt-0.5 text-caption text-gray-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      {Icon && (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-400">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <p className="text-body font-medium text-gray-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-caption text-gray-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorNotice({ title = "Something went wrong", children }: { title?: string; children?: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-control border border-red-200 bg-red-50 px-4 py-3 text-body text-red-800">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-0.5 text-caption text-red-700">{children}</div>}
    </div>
  );
}

/* ──────────────────────────────── Forms ──────────────────────────────── */

export const inputClass =
  "block w-full rounded-control border border-gray-300 bg-white px-3 py-2 text-body text-gray-900 " +
  "placeholder:text-gray-400 transition-colors " +
  "focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/15 " +
  "disabled:bg-gray-50 disabled:text-gray-500 aria-[invalid=true]:border-brand-red";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClass, "h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputClass, "min-h-24", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(inputClass, "h-9 pr-8", className)} {...props} />;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-label text-gray-700">
        {label}
        {required && <span className="ml-0.5 text-brand-red">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-caption text-brand-red">{error}</p>
      ) : (
        hint && <p className="text-caption text-gray-500">{hint}</p>
      )}
    </div>
  );
}

/* ──────────────────────────────── Tables ──────────────────────────────── */

export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full border-collapse text-left text-body">{children}</table>
    </div>
  );
}

export function Th({ children, className, align = "left" }: { children?: React.ReactNode; className?: string; align?: "left" | "right" }) {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-overline uppercase text-gray-500",
        align === "right" && "text-right",
        className
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className, align = "left", colSpan }: { children?: React.ReactNode; className?: string; align?: "left" | "right"; colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={cn("border-b border-gray-100 px-4 py-3 align-middle text-gray-700", align === "right" && "text-right", className)}>
      {children}
    </td>
  );
}

/* ──────────────────────────────── Badges ──────────────────────────────── */

type BadgeVariant = "blue" | "red" | "green" | "gray" | "orange" | "purple";

const badgeVariants: Record<BadgeVariant, string> = {
  blue: "bg-brand-blue/10 text-brand-blue",
  red: "bg-red-50 text-red-700",
  green: "bg-emerald-50 text-emerald-700",
  gray: "bg-gray-100 text-gray-700",
  orange: "bg-amber-50 text-amber-700",
  purple: "bg-purple-50 text-purple-700",
};

export function Badge({ children, variant = "gray", className }: { children: React.ReactNode; variant?: BadgeVariant; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-medium", badgeVariants[variant], className)}>
      {children}
    </span>
  );
}

/** Lead workflow status colours, shared by the dashboard and the inbox. */
export const LEAD_STATUS_VARIANT: Record<string, BadgeVariant> = {
  New: "red",
  Processing: "blue",
  Resolved: "green",
};

/* ───────────────────────── Legacy names (kept for existing imports) ───────────────────────── */

export const AdminBadge = Badge;

export function AdminSectionHeader(props: { title: string; description?: string; actions?: React.ReactNode }) {
  return <PageHeader {...props} />;
}

export function AdminBackButton({ href, label = "Go back" }: { href: string; label?: string }) {
  return (
    <Link href={href} className={buttonClass("secondary", "md")}>
      <ArrowLeft />
      {label}
    </Link>
  );
}
