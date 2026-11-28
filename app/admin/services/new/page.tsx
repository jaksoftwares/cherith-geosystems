import { getCategories } from "@/lib/api/services";
import { ServiceForm } from "@/components/admin/service-form";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "New service | Cherith Admin" };

export default async function NewServicePage() {
  const categories = await getCategories();

  return (
    <div>
      <PageHeader title="New service" back={{ href: "/admin/services", label: "Services" }} />
      <ServiceForm categories={categories} />
    </div>
  );
}
