import { Card, PageHeader } from "@/components/admin/ui";
import { MediaBrowser } from "@/components/admin/media-browser";

export const metadata = { title: "Media library | Cherith Admin" };

export default function MediaPage() {
  return (
    <div>
      <PageHeader
        title="Media library"
        description="Every image, video and document uploaded from the admin. Click a file to copy its link."
      />
      <Card>
        <MediaBrowser mode="page" folder="media" />
      </Card>
    </div>
  );
}
