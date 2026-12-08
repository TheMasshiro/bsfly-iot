import { Page, Skeleton } from "@/components/ui";

export default function About() {
  return (
    <Page title="About">
      <Skeleton variant="card" count={2} />
    </Page>
  );
}
