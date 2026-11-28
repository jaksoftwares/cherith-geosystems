import Image from "next/image";
import Link from "next/link";
import { Plus, Eye, Edit2, Map, Search } from "lucide-react";
import { getServices } from "@/lib/api/services";
import { optimizeImage } from "@/lib/utils";
import { deleteService, moveService } from "@/app/admin/services/actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { ReorderButtons } from "@/components/admin/reorder-buttons";
import { Badge, ButtonLink, Card, EmptyState, Input, PageHeader, Table, Td, Th, iconButtonClass } from "@/components/admin/ui";

export const metadata = { title: "Services | Cherith Admin" };

export default async function ServicesAdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: rawQ } = await searchParams;
  const q = (rawQ ?? "").trim().toLowerCase();

  const services = await getServices();
  const visible = q
    ? services.filter(
        (s) => s.title.toLowerCase().includes(q) || (s.service_categories?.name ?? "").toLowerCase().includes(q)
      )
    : services;

  return (
    <div>
      <PageHeader
        title="Services"
        description={`${services.length} services shown on the public site, in display order.`}
        actions={
          <ButtonLink href="/admin/services/new">
            <Plus /> New service
          </ButtonLink>
        }
      />

      <Card bodyClassName="p-0">
        <div className="border-b border-gray-100 p-4">
          <form action="/admin/services" method="get" className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input type="search" name="q" defaultValue={rawQ ?? ""} placeholder="Search by title or category" className="pl-9" aria-label="Search services" />
          </form>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon={Map}
            title={q ? "No services match your search" : "No services yet"}
            description={q ? "Try a different word, or clear the search." : "Add your first service to show it on the website."}
            action={!q && <ButtonLink href="/admin/services/new"><Plus /> New service</ButtonLink>}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="w-20">Order</Th>
                <Th>Service</Th>
                <Th>Category</Th>
                <Th>Sub-services</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {visible.map((service, index) => (
                <tr key={service.id} className="hover:bg-gray-50">
                  <Td>
                    {q ? (
                      // Reordering is only offered on the full list, so "up" and "down" mean what they look like.
                      <span className="tabular-nums text-gray-500">{index + 1}</span>
                    ) : (
                      <ReorderButtons
                        action={moveService.bind(null, service.id)}
                        isFirst={index === 0}
                        isLast={index === visible.length - 1}
                        label={service.title}
                      />
                    )}
                  </Td>
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-14 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
                        {service.image_url && (
                          <Image
                            src={service.image_url.startsWith("http") ? optimizeImage(service.image_url, 120) : service.image_url}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/services/${service.slug}`} className="font-medium text-gray-900 hover:text-brand-blue">
                          {service.title}
                        </Link>
                        <p className="truncate text-caption text-gray-500">/services/{service.slug}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant="blue">{service.service_categories?.name ?? "Uncategorised"}</Badge>
                  </Td>
                  <Td className="tabular-nums">{service.sub_services?.length ?? 0}</Td>
                  <Td align="right">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/services/${service.slug}`} target="_blank" className={iconButtonClass()} aria-label={`View ${service.title} on site`} title="View on site">
                        <Eye />
                      </Link>
                      <Link href={`/admin/services/${service.slug}`} className={iconButtonClass()} aria-label={`Edit ${service.title}`} title="Edit">
                        <Edit2 />
                      </Link>
                      <DeleteButton action={deleteService.bind(null, service.id)} itemName={service.title} className={iconButtonClass("danger")} />
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
