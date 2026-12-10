import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { requireActor } from "@/lib/auth";
import { REGIONS } from "@/lib/domain";
import { NewBatchForm } from "./NewBatchForm";

export const metadata: Metadata = { title: "Register a harvest" };

export default async function NewBatchPage() {
  const actor = await requireActor();
  if (actor.role !== "farm") redirect("/dashboard");
  const region = REGIONS.find((r) => actor.location?.includes(r));
  return (
    <>
      <AppHeader actor={actor} />
      <main className="mx-auto max-w-3xl px-5 py-8">
        <p className="eyebrow">New batch</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-tea-950">Register a harvest</h1>
        <p className="mb-6 text-sm text-tea-900/60">This is the first page of the batch’s passport. Everything after this links back to it.</p>
        <NewBatchForm defaultLocation={actor.location ?? ""} defaultRegion={region} />
      </main>
    </>
  );
}
