import { ErrorNotice, PageHeader } from "@/components/admin/ui";
import { ResourceManager } from "@/components/admin/resource-manager";
import { loadResourceRows } from "@/lib/admin/load-resource";

export const metadata = { title: "Team & partners | Cherith Admin" };

export default async function PartnersAdminPage() {
  const [team, partners] = await Promise.all([loadResourceRows("leadership"), loadResourceRows("partners")]);
  const error = team.error ?? partners.error;

  return (
    <div className="space-y-6">
      <PageHeader title="Team & partners" description="The people and organisations shown on the website." />
      {error && <ErrorNotice title="Couldn't load everything">{error}</ErrorNotice>}
      <ResourceManager resource="leadership" rows={team.rows} />
      <ResourceManager resource="partners" rows={partners.rows} />
    </div>
  );
}
