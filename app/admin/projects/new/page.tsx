import { ProjectForm } from "@/components/admin/project-form";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "New project | Cherith Admin" };

export default function NewProjectPage() {
  return (
    <div>
      <PageHeader title="New project" back={{ href: "/admin/projects", label: "Projects" }} />
      <ProjectForm />
    </div>
  );
}
