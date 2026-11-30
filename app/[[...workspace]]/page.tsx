import { notFound } from "next/navigation";
import { workspaceRoute } from "../../lib/workspace";

export function generateStaticParams() {
  return [[], ["courses"], ["add-course"], ["how-it-works"]].map((workspace) => ({ workspace }));
}

export default async function Page({ params }: { params: Promise<{ workspace?: string[] }> }) {
  const { workspace = [] } = await params;
  if (workspaceRoute(`/${workspace.join("/")}`).page === "missing") notFound();
  return null;
}
