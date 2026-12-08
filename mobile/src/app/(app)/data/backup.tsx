import { Page, Skeleton } from "@/components/ui";

export default function Backup() {
  return (
    <Page title="Export data">
      <Skeleton variant="card" count={2} />
    </Page>
  );
}
