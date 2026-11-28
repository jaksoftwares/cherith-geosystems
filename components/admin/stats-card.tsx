import Link from "next/link";
import { cn } from "@/lib/cn";

interface StatsCardProps {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  /** Highlights the value in brand red, e.g. for unread counts above zero. */
  emphasis?: boolean;
}

export function StatsCard({ label, value, hint, href, emphasis }: StatsCardProps) {
  const body = (
    <>
      <p className="text-label text-gray-500">{label}</p>
      <p className={cn("mt-1 font-cherith text-3xl font-semibold tabular-nums", emphasis ? "text-brand-red" : "text-gray-900")}>
        {value}
      </p>
      {hint && <p className="mt-1 text-caption text-gray-500">{hint}</p>}
    </>
  );

  const className = "block rounded-card border border-gray-200 bg-white p-5 shadow-card";

  return href ? (
    <Link href={href} className={cn(className, "transition-colors hover:border-gray-300")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
