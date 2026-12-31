import { notFound } from "next/navigation";
import { MISSIONS } from "@/data/missions";
import type { MissionId } from "@/lib/types";
import { Mission } from "./Mission";

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(MISSIONS).map((id) => ({ id }));

export default async function Page({ params }: PageProps<"/missions/[id]">) {
  const { id } = await params;
  if (!(id in MISSIONS)) notFound();
  return <Mission id={id as MissionId} />;
}
