import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { workspaceRoute } from "../../lib/workspace";

export function generateStaticParams() {
  return [[], ["courses"], ["add-course"], ["how-it-works"], ["about"]].map((workspace) => ({ workspace }));
}

type Props = { params: Promise<{ workspace?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { workspace = [] } = await params;
  if (!workspace.length) return {};
  const route = workspaceRoute(`/${workspace.map(encodeURIComponent).join("/")}`);
  const title = route.page === "course" ? (route.lessonId ? "Lesson" : "Course overview")
    : { library: "All courses", add: "Add course", guide: "How it works", about: "About the developer", missing: "Page unavailable" }[route.page];
  return { title: `${title} | E-Progress Tracker` };
}

export default async function Page({ params }: Props) {
  const { workspace = [] } = await params;
  if (workspaceRoute(`/${workspace.map(encodeURIComponent).join("/")}`).page === "missing") notFound();
  return null;
}
