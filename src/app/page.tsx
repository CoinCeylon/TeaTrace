import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Coins,
  Fingerprint,
  Globe,
  Link2,
  Lock,
  QrCode,
  ScanLine,
  Scale,
  ShieldCheck,
  Ship,
  Sprout,
  Users,
} from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { LogoMark } from "@/components/Logo";
import { networkStats } from "@/lib/batches";
import { chainConfig } from "@/lib/cardano";

export const dynamic = "force-dynamic";

export default function Home() {
  const stats = networkStats();
  const cfg = chainConfig();

  return (
    <main>
      {/* HERO */}
      <section className="contours relative overflow-hidden bg-tea-950 text-white">
        <SiteNav />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-24 lg:grid-cols-[1.15fr_1fr]">
          <div className="animate-fade-up">
            <p className="eyebrow !text-gold-300">Ceylon tea & spices · Built on Cardano</p>
            <h1 className="mt-4 font-display text-5xl leading-[1.05] font-semibold sm:text-6xl">
              Prove every cup is <span className="text-gold-300 italic">truly Ceylon.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/75">
              TeaTrace gives every batch a tamper-proof passport, from the estate where it was plucked to the shelf in Hamburg or Tokyo. Buyers scan
              one QR code and see the whole journey, checked against the Cardano blockchain.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="btn-gold !px-5 !py-3 !text-base">
                Try the live demo <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/verify/TT-2026-0001" className="btn !px-5 !py-3 !text-base border border-white/20 text-white hover:bg-white/10">
                <ScanLine className="h-4 w-4" /> See a verified batch
              </Link>
            </div>
            <p className="mt-6 text-xs text-white/50">
              Network: Cardano {cfg.network} {cfg.mode === "simulated" ? "(demo mode)" : "testnet"}
            </p>
          </div>

          {/* Phone preview */}
          <div className="relative mx-auto w-full max-w-sm animate-fade-up [animation-delay:150ms]">
            <div className="absolute -inset-6 rounded-[3rem] bg-gold-400/10 blur-2xl" aria-hidden />
            <div className="relative rounded-[2.5rem] border border-white/15 bg-tea-900 p-3 shadow-2xl">
              <div className="rounded-[2rem] bg-cream p-5 text-ink">
                <div className="flex items-center gap-2">
                  <LogoMark className="h-6 w-6" />
                  <span className="text-xs font-semibold tracking-widest text-tea-900/50 uppercase">Batch passport</span>
                </div>
                <p className="mt-4 font-mono text-xs text-gold-600">TT-2026-0001</p>
                <p className="font-display text-2xl font-semibold text-tea-950">Ceylon Black Tea</p>
                <p className="text-sm text-tea-900/60">Nuwara Eliya · 1,868 m · BOPF</p>
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-tea-950 p-3 text-white">
                  <div className="grid h-12 w-12 place-items-center rounded-full border-4 border-tea-400 font-display text-lg font-semibold">100</div>
                  <div>
                    <p className="flex items-center gap-1 font-semibold text-tea-200">
                      <ShieldCheck className="h-4 w-4" /> Authentic Ceylon origin
                    </p>
                    <p className="text-xs text-white/60">12 steps verified on Cardano</p>
                  </div>
                </div>
                <ol className="mt-4 space-y-2.5 text-sm">
                  {[
                    { Icon: Sprout, t: "Hand plucked", s: "Ella Ridge Estate" },
                    { Icon: BadgeCheck, t: "Lab tested & certified", s: "Island Quality Labs" },
                    { Icon: Ship, t: "Shipped from Colombo", s: "Lanka Leaf Exports" },
                  ].map(({ Icon, t, s }) => (
                    <li key={t} className="flex items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-tea-800 text-gold-200">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>
                        <b className="block leading-tight text-tea-950">{t}</b>
                        <span className="text-xs text-tea-900/60">{s}</span>
                      </span>
                      <ShieldCheck className="ml-auto h-4 w-4 text-tea-500" />
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE STATS */}
      <section className="relative z-10 mx-auto -mt-10 max-w-5xl px-5">
        <div className="card grid grid-cols-2 divide-tea-900/10 sm:grid-cols-4 sm:divide-x">
          {[
            { n: stats.batches, l: "Batches tracked" },
            { n: stats.events, l: "Steps recorded" },
            { n: Math.round(stats.kg), l: "kg traced at harvest" },
            { n: stats.scans, l: "Consumer verifications" },
          ].map((s) => (
            <div key={s.l} className="p-5 text-center">
              <p className="font-display text-3xl font-semibold text-tea-900">{s.n.toLocaleString("en-US")}</p>
              <p className="mt-1 text-xs font-semibold tracking-wide text-tea-900/50 uppercase">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PROBLEM */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <p className="eyebrow">The problem</p>
        <h2 className="mt-3 max-w-3xl font-display text-4xl font-semibold text-tea-950">
          “Pure Ceylon” is one of the most valuable labels in the world, and one of the easiest to fake.
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              Icon: Boxes,
              t: "Blending fraud",
              d: "Cheaper non-origin tea and cassia are mixed into Ceylon tea and cinnamon after they leave the estate. Paper records can’t show where the extra kilos came from.",
            },
            {
              Icon: Fingerprint,
              t: "Certificates are just paper",
              d: "Origin, organic and lab certificates are PDFs and stamps. Importers in the EU and Japan have no fast way to check them, so they pay for re-testing or walk away.",
            },
            {
              Icon: Users,
              t: "Growers can’t prove quality",
              d: "Smallholders and estates who do things right can’t prove it to the final buyer, so the price premium for genuine Ceylon is captured by others along the chain.",
            },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-100 text-gold-600">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-xl font-semibold text-tea-950">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-tea-900/70">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="bg-tea-50 py-24">
        <div className="mx-auto max-w-6xl px-5">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 font-display text-4xl font-semibold text-tea-950">Four steps, from leaf to shelf</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {[
              { Icon: Sprout, t: "Register the harvest", d: "The estate registers a batch. TeaTrace mints a one-of-one batch passport NFT on Cardano." },
              { Icon: Link2, t: "Record every hand-over", d: "Factory, lab, exporter and buyer each sign their step. Every step is hash-linked to the one before." },
              { Icon: Scale, t: "Automatic checks", d: "Weights must only fall from leaf to export. If kilos appear from nowhere, the batch is flagged." },
              { Icon: QrCode, t: "Scan to verify", d: "Anyone scans the QR on the pack and sees the journey, checked live against Cardano. No app, no login." },
            ].map(({ Icon, t, d }, i) => (
              <div key={t} className="relative">
                <span className="font-display text-6xl font-semibold text-tea-200">0{i + 1}</span>
                <span className="absolute top-3 right-0 grid h-10 w-10 place-items-center rounded-xl bg-tea-800 text-gold-200">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-tea-950">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-tea-900/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CARDANO */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Why a blockchain</p>
            <h2 className="mt-3 font-display text-4xl font-semibold text-tea-950">Nobody can quietly rewrite history. Not even us.</h2>
            <p className="mt-4 text-tea-900/70">
              A normal database can be edited by whoever runs it. TeaTrace writes a fingerprint of every step to Cardano, a public ledger no single company
              controls. If anyone changes a record later, the fingerprint stops matching and every buyer sees it.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {[
              { Icon: ShieldCheck, t: "Tamper-evident", d: "SHA-256 fingerprints in transaction metadata, chained step to step." },
              { Icon: Coins, t: "Cents per step", d: "A Cardano transaction costs around 0.2 ADA, far less than one re-test." },
              { Icon: BadgeCheck, t: "Native batch passports", d: "Each batch is a CIP-25 NFT under one verified issuer policy." },
              { Icon: Lock, t: "Prices stay private", d: "Prices and shipping documents are sealed. Only their commitment is public." },
            ].map(({ Icon, t, d }) => (
              <li key={t} className="card p-5">
                <Icon className="h-5 w-5 text-tea-600" />
                <p className="mt-3 font-semibold text-tea-950">{t}</p>
                <p className="mt-1 text-sm text-tea-900/70">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* BUSINESS */}
      <section id="business" className="contours bg-tea-950 py-24 text-white">
        <div className="mx-auto max-w-6xl px-5">
          <p className="eyebrow !text-gold-300">Who pays, and why</p>
          <h2 className="mt-3 max-w-3xl font-display text-4xl font-semibold">Exporters pay a small fee per batch to win buyers who pay more for proof.</h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              {
                t: "Exporters",
                p: "Per-batch fee",
                d: "Cheaper than one rejected container. Proof of origin wins premium contracts with EU and Japanese buyers and speeds up due diligence.",
              },
              {
                t: "Importers & brands",
                p: "Verification API",
                d: "Plug batch verification into their ERP and show a consumer story on pack. The public JSON API is already live in this MVP.",
              },
              {
                t: "Growers",
                p: "Free",
                d: "Estates and smallholder societies record harvests for free from a phone, and get paid more for provable quality.",
              },
            ].map((c) => (
              <div key={c.t} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <p className="text-sm font-semibold text-gold-300">{c.p}</p>
                <h3 className="mt-1 font-display text-2xl font-semibold">{c.t}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">{c.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-gold-400/30 bg-gold-400/10 p-6 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <Globe className="mt-1 h-6 w-6 shrink-0 text-gold-300" />
              <div>
                <p className="font-display text-xl font-semibold">Pilot path</p>
                <p className="text-sm text-white/70">One estate, one factory, one exporter and one overseas buyer, tracking a single shipment end to end on Cardano.</p>
              </div>
            </div>
            <Link href="/login" className="btn-gold shrink-0">
              Open the demo <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-10 text-sm text-tea-900/60 sm:flex-row">
        <p>© {new Date().getFullYear()} TeaTrace · UniHack 2026 · Apache 2.0</p>
        <p>Made in Sri Lanka, anchored on Cardano.</p>
      </footer>
    </main>
  );
}
