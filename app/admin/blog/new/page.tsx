import { BlogForm } from "@/components/admin/blog-form";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "New post | Cherith Admin" };

export default function NewBlogPage() {
  return (
    <div>
      <PageHeader title="New post" back={{ href: "/admin/blog", label: "Blog" }} />
      <BlogForm />
    </div>
  );
}
