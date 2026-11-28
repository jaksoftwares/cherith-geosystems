import { ErrorNotice, PageHeader } from "@/components/admin/ui";
import { ResourceManager } from "@/components/admin/resource-manager";
import { loadResourceRows } from "@/lib/admin/load-resource";

export const metadata = { title: "Testimonials | Cherith Admin" };

export default async function TestimonialsAdminPage() {
  const { rows, error } = await loadResourceRows("testimonials");

  return (
    <div className="space-y-6">
      <PageHeader title="Testimonials" description="Client quotes on the home page, in the order shown." />
      {error && <ErrorNotice title="Couldn't load testimonials">{error}</ErrorNotice>}
      <ResourceManager resource="testimonials" rows={rows} />
    </div>
  );
}
