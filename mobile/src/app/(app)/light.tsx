import { Page, Skeleton } from "@/components/ui";

export default function Light() {
  return (
    <Page title="Light">
      <Skeleton variant="card" count={2} />
    </Page>
  );
}
