import { Page, Skeleton } from "@/components/ui";

export default function Dashboard() {
  return (
    <Page title="Rack">
      <Skeleton variant="card" count={2} />
    </Page>
  );
}
