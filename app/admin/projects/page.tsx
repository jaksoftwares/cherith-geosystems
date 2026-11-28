import Image from "next/image";
import Link from "next/link";
import { Plus, Eye, Edit2, Briefcase, Search, Star } from "lucide-react";
import { getProjects } from "@/lib/api/projects";
import { optimizeImage } from "@/lib/utils";
import { deleteProject } from "@/app/admin/projects/actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { Badge, Button, ButtonLink, Card, EmptyState, Input, PageHeader, Select, Table, Td, Th, iconButtonClass } from "@/components/admin/ui";

export const metadata = { title: "Projects | Cherith Admin" };

export default async function ProjectsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; featured?: string }>;
}) {
  const { q: rawQ, category, featured } = await searchParams;
  const q = (rawQ ?? "").trim().toLowerCase();

  const projects = await getProjects();
  const categories = Array.from(new Set(projects.map((p) => p.category).filter(Boolean))).sort();
  const featuredCount = projects.filter((p) => p.featured).length;

  const visible = projects.filter((p) => {
    if (category && p.category !== category) return false;
    if (featured === "1" && !p.featured) return false;
    if (!q) return true;
    return [p.title, p.client, p.location].some((v) => (v ?? "").toLowerCase().includes(q));
  });
  const isFiltered = Boolean(q || category || featured);

  return (
    <div>
      <PageHeader
        title="Projects"
        description={`${projects.length} projects in the portfolio, ${featuredCount} featured on the home page.`}
        actions={
          <ButtonLink href="/admin/projects/new">
            <Plus /> New project
          </ButtonLink>
        }
      />

      <Card bodyClassName="p-0">
        <form action="/admin/projects" method="get" className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input type="search" name="q" defaultValue={rawQ ?? ""} placeholder="Search title, client or location" className="pl-9" aria-label="Search projects" />
          </div>
          <Select name="category" defaultValue={category ?? ""} className="sm:w-48" aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-2 text-label text-gray-700">
            <input type="checkbox" name="featured" value="1" defaultChecked={featured === "1"} className="h-4 w-4 rounded border-gray-300 text-brand-blue" />
            Featured only
          </label>
          <div className="flex gap-2 sm:ml-auto">
            <Button type="submit" variant="secondary">Apply</Button>
            {isFiltered && (
              <ButtonLink href="/admin/projects" variant="ghost">
                Clear
              </ButtonLink>
            )}
          </div>
        </form>

        {visible.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title={isFiltered ? "No projects match these filters" : "No projects yet"}
            description={isFiltered ? "Change or clear the filters to see more." : "Add your first project to start the portfolio."}
            action={!isFiltered && <ButtonLink href="/admin/projects/new"><Plus /> New project</ButtonLink>}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Project</Th>
                <Th>Category</Th>
                <Th>Client</Th>
                <Th>Location</Th>
                <Th>Year</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {visible.map((project) => (
                <tr key={project.id} className="hover:bg-gray-50">
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-14 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
                        {project.image_url && (
                          <Image
                            src={project.image_url.startsWith("http") ? optimizeImage(project.image_url, 120) : project.image_url}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/projects/${project.slug}`} className="line-clamp-1 font-medium text-gray-900 hover:text-brand-blue">
                          {project.title}
                        </Link>
                        {project.featured && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-caption text-amber-700">
                            <Star className="h-3 w-3 fill-current" /> Featured
                          </span>
                        )}
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant="blue">{project.category}</Badge>
                  </Td>
                  <Td className="max-w-48 truncate">{project.client || "—"}</Td>
                  <Td className="max-w-40 truncate">{project.location || "—"}</Td>
                  <Td className="tabular-nums">{project.year || "—"}</Td>
                  <Td align="right">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/projects/${project.slug}`} target="_blank" className={iconButtonClass()} aria-label={`View ${project.title} on site`} title="View on site">
                        <Eye />
                      </Link>
                      <Link href={`/admin/projects/${project.slug}`} className={iconButtonClass()} aria-label={`Edit ${project.title}`} title="Edit">
                        <Edit2 />
                      </Link>
                      <DeleteButton action={deleteProject.bind(null, project.id)} itemName={project.title} className={iconButtonClass("danger")} />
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
