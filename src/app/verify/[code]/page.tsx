import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { CircleAlert, CircleCheck, ExternalLink, Info, ScanLine, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Timeline } from "@/components/Timeline";
import { TrustRing } from "@/components/TrustRing";
import { recordScan, scanStats, verifyBatch, type Verification } from "@/lib/batches";
import { METADATA_LABEL, explorerTokenUrl } from "@/lib/cardano";
import { fmtDate, fmtKg, roleLabel } from "@/lib/format";
import { currentActor } from "@/lib/auth";
import { JourneyStrip } from "@/components/JourneyStrip";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ code: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { code } = await params;
  return { title: `Verify ${decodeURIComponent(code).toUpperCase()}` };
}

const VERDICT: Record<Verification["verdict"], { title: string; text: string; Icon: typeof ShieldCheck; tone: string }> = {
  authentic: {
    title: "Authentic Ceylon origin",
    text: "Every step of this batch is recorded, unaltered and anchored on Cardano.",
    Icon: ShieldCheck,
    tone: "text-tea-300",
  },
  caution: {
    title: "Verified, with notes",
    text: "The record is intact, but some checks are not complete yet.",
    Icon: ShieldAlert,
    tone: "text-gold-300",
  },
  warning: {
    title: "Issues found",
    text: "The record is intact, but the supply chain reported problems with this batch.",
    Icon: ShieldAlert,
    tone: "text-red-300",
  },
  tampered: {
    title: "Record was altered",
    text: "Some data no longer matches its original fingerprint. Do not trust this label.",
    Icon: ShieldX,
    tone: "text-red-300",
  },
};

export default async function VerifyPage({ params, searchParams }: Params) {
  const { code: rawCode } = await params;
  const { preview } = await searchParams;
  const code = decodeURIComponent(rawCode).toUpperCase();
  const v = await verifyBatch(code);

  if (!v) return <NotFound code={code} />;

  const actor = await currentActor();
  if (!preview && !actor) {
    const h = await headers();
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
    recordScan(v.batch.id, `${ip}|${h.get("user-agent") ?? ""}`, h.get("user-agent"));
  }
  const scans = scanStats(v.batch.id);
  const verdict = VERDICT[v.verdict];
  const inProgress = v.batch.status === "active" && v.verdict !== "tampered";

  return (
    <main className="min-h-screen pb-16">
      {/* Hero */}
      <section className="contours bg-tea-950 text-white">
        <div className="mx-auto max-w-3xl px-5 pt-6 pb-10">
          <div className="flex items-center justify-between">
            <Logo dark />
            <span className="chip bg-white/10 text-white/80">
              <ScanLine className="h-3.5 w-3.5" /> Batch passport
            </span>
          </div>

          <div className="mt-8 animate-fade-up">
            <p className="eyebrow !text-gold-300">{v.batch.code}</p>
            <h1 className="mt-2 font-display text-4xl leading-tight font-semibold sm:text-5xl">{v.batch.product}</h1>
            <p className="mt-2 text-white/70">
              Single origin from <b className="text-white">{v.batch.region}</b>, Sri Lanka · {fmtKg(v.batch.quantity_kg)} at harvest
            </p>
          </div>

          <div className="mt-8 flex flex-col items-center gap-6 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur sm:flex-row sm:items-center">
            <TrustRing score={v.score} verdict={v.verdict} />
            <div className="text-center sm:text-left">
              <p className={`inline-flex items-center gap-2 font-display text-2xl font-semibold ${verdict.tone}`}>
                <verdict.Icon className="h-7 w-7" /> {verdict.title}
              </p>
              <p className="mt-1 text-white/75">{verdict.text}</p>
              <p className="mt-3 text-xs text-white/50">
                {v.mode === "live" ? `Checked live against Cardano ${v.network}` : "Demo mode: fingerprints checked locally"} · Verified{" "}
                {scans.total.toLocaleString("en-US")} time{scans.total === 1 ? "" : "s"}
                {scans.first ? ` since ${fmtDate(scans.first)}` : ""}
              </p>
              {inProgress && <p className="mt-2 chip bg-gold-400/20 text-gold-200">Batch still moving through the supply chain</p>}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-5">
        {/* Journey */}
        <section className="-mt-6">
          <JourneyStrip events={v.events} holder={v.holder} status={v.batch.status} />
        </section>

        {/* Checks */}
        <section className="mt-10">
          <h2 className="font-display text-2xl font-semibold text-tea-950">What we checked</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {v.checks.map((c) => {
              const Icon = c.ok ? CircleCheck : c.warn ? Info : CircleAlert;
              const tone = c.ok ? (c.warn ? "text-gold-500" : "text-tea-500") : c.warn ? "text-gold-500" : "text-red-600";
              return (
                <div key={c.key} className={`card flex gap-3 p-4 ${!c.ok && !c.warn ? "border-red-200 bg-red-50/50" : ""}`}>
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone}`} />
                  <div>
                    <p className="font-semibold text-tea-950">{c.label}</p>
                    <p className="text-sm text-tea-900/70">{c.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Timeline */}
        <section className="mt-12">
          <h2 className="font-display text-2xl font-semibold text-tea-950">The journey, step by step</h2>
          <p className="mt-1 text-sm text-tea-900/60">Each step is signed by the business that recorded it and fingerprinted on Cardano.</p>
          <div className="mt-6">
            <Timeline events={v.events} network={v.network} />
          </div>
        </section>

        {/* Verify yourself */}
        <section className="mt-12 card overflow-hidden">
          <div className="bg-tea-900 px-5 py-4 text-white">
            <h2 className="font-display text-xl font-semibold">Don’t trust us. Check it yourself.</h2>
            <p className="text-sm text-white/70">TeaTrace cannot quietly change history. Anyone can check these facts on a public Cardano explorer.</p>
          </div>
          <div className="grid gap-4 p-5 text-sm sm:grid-cols-2">
            <div>
              <p className="label">Metadata label</p>
              <p className="font-mono text-tea-950">{METADATA_LABEL}</p>
              <p className="mt-1 text-tea-900/60">Every step’s transaction carries its fingerprint under this label. Open any step’s proof above to jump to it.</p>
            </div>
            <div>
              <p className="label">Batch passport NFT</p>
              {v.batch.policy_id && v.batch.asset_name ? (
                <a
                  className="inline-flex items-center gap-1 font-mono break-all text-tea-700 underline"
                  href={explorerTokenUrl(v.batch.policy_id, v.batch.asset_name, v.network)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {v.batch.policy_id.slice(0, 16)}…{v.batch.code} <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <p className="text-tea-900/60">{v.mode === "live" ? "Minting…" : "Minted when connected to Cardano (demo mode)."}</p>
              )}
              <p className="mt-1 text-tea-900/60">A one-of-one token minted under the TeaTrace issuer policy when the batch was registered.</p>
            </div>
            <div className="sm:col-span-2">
              <p className="label">Current custodian</p>
              <p className="text-tea-950">
                {v.holder?.org} · {v.holder ? roleLabel(v.holder.role) : ""}
              </p>
            </div>
          </div>
        </section>

        <footer className="mt-12 flex flex-col items-center gap-2 text-center text-xs text-tea-900/50">
          <p>TeaTrace · Proof of origin for Ceylon tea and spices · Built on Cardano</p>
          <Link href="/verify" className="font-semibold text-tea-700 hover:underline">
            Check another product
          </Link>
        </footer>
      </div>
    </main>
  );
}

function NotFound({ code }: { code: string }) {
  return (
    <main className="contours grid min-h-screen place-items-center bg-tea-950 px-5 text-white">
      <div className="max-w-md text-center animate-fade-up">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-red-500/15">
          <ShieldX className="h-10 w-10 text-red-300" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-semibold">Not a registered batch</h1>
        <p className="mt-3 text-white/70">
          The code <span className="font-mono text-white">{code}</span> does not exist in TeaTrace. If it came from a product label, the label may be counterfeit.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/verify" className="btn-gold">
            Try another code
          </Link>
          <Link href="/" className="btn border border-white/20 text-white hover:bg-white/10">
            About TeaTrace
          </Link>
        </div>
      </div>
    </main>
  );
}
