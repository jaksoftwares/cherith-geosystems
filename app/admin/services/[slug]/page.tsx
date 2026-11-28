import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getCategories, getServiceBySlug } from "@/lib/api/services";
import { ServiceForm } from "@/components/admin/service-form";
import { PageHeader, buttonClass } from "@/components/admin/ui";

export const metadata = { title: "Edit service | Cherith Admin" };

export default async function EditServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [categories, service] = await Promise.all([getCategories(), getServiceBySlug(slug)]);

  if (!service) notFound();

  return (
    <div>
      <PageHeader
        title={service.title}
        back={{ href: "/admin/services", label: "Services" }}
        actions={
          <Link href={`/services/${service.slug}`} target="_blank" className={buttonClass("secondary")}>
            <ExternalLink /> View on site
          </Link>
        }
      />
      <ServiceForm key={service.id} service={service} categories={categories} />
    </div>
  );
}
