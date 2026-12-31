import { CATEGORIES } from "@/data/awards";
import { Award } from "./Award";

export const dynamicParams = false;
export const generateStaticParams = () => CATEGORIES.map((c) => ({ id: c.id }));

export default async function Page({ params }: PageProps<"/awards/[id]">) {
  const { id } = await params;
  // Keyed so that moving to the next award starts with a clean ballot.
  return <Award key={id} id={id} />;
}
