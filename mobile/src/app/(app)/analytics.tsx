import { Page, Skeleton } from "@/components/ui";

export default function Analytics() {
  return (
    <Page title="Trends">
      <Skeleton variant="card" count={2} />
    </Page>
  );
}
