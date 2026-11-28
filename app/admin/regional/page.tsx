import { ErrorNotice, PageHeader } from "@/components/admin/ui";
import { ResourceManager } from "@/components/admin/resource-manager";
import { loadResourceRows } from "@/lib/admin/load-resource";

export const metadata = { title: "Regional reach | Cherith Admin" };

export default async function RegionalAdminPage() {
  const { rows, error } = await loadResourceRows("regional");

  return (
    <div className="space-y-6">
      <PageHeader title="Regional reach" description="Countries the company has worked in, shown on the Experience page." />
      {error && <ErrorNotice title="Couldn't load regions">{error}</ErrorNotice>}
      <ResourceManager resource="regional" rows={rows} />
    </div>
  );
}
