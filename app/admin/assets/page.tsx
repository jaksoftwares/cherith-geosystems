import { ErrorNotice, PageHeader } from "@/components/admin/ui";
import { ResourceManager } from "@/components/admin/resource-manager";
import { loadResourceRows } from "@/lib/admin/load-resource";

export const metadata = { title: "Assets inventory | Cherith Admin" };

export default async function AssetsAdminPage() {
  const { rows, error } = await loadResourceRows("assets");

  return (
    <div className="space-y-6">
      <PageHeader title="Assets inventory" description="Internal record of equipment and software. Only admins can see this." />
      {error && <ErrorNotice title="Couldn't load assets">{error}</ErrorNotice>}
      <ResourceManager resource="assets" rows={rows} />
    </div>
  );
}
