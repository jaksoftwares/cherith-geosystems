import Image from "next/image";
import Link from "next/link";

/** Shared frame for the sign-in, password and registration pages. Uses the admin design tokens. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="admin-theme flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" className="mx-auto mb-8 block h-10 w-40 relative" aria-label="Cherith GeoSystems home">
          <Image src="/logos/1_cherith_master.svg" alt="Cherith GeoSystems" fill className="object-contain" priority />
        </Link>
        <div className="rounded-card border border-gray-200 bg-white p-6 shadow-card sm:p-8">
          <h1 className="font-cherith text-page-title text-gray-900">{title}</h1>
          {description && <p className="mt-1 text-body text-gray-500">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-caption text-gray-500">{footer}</div>}
      </div>
    </div>
  );
}
