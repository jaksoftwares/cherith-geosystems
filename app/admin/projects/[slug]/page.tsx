import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getProjectBySlug } from "@/lib/api/projects";
import { ProjectForm } from "@/components/admin/project-form";
import { PageHeader, buttonClass } from "@/components/admin/ui";

export const metadata = { title: "Edit project | Cherith Admin" };

export default async function EditProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) notFound();

  return (
    <div>
      <PageHeader
        title={project.title}
        back={{ href: "/admin/projects", label: "Projects" }}
        actions={
          <Link href={`/projects/${project.slug}`} target="_blank" className={buttonClass("secondary")}>
            <ExternalLink /> View on site
          </Link>
        }
      />
      <ProjectForm key={project.id} project={project} />
    </div>
  );
}
