import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Building2, ChevronRight, Factory, FlaskConical, Sprout, Store } from "lucide-react";
import { Logo } from "@/components/Logo";
import { currentActor, listActors } from "@/lib/auth";
import type { Role } from "@/lib/domain";
import { roleLabel } from "@/lib/format";
import { LoginForm, QuickLogin } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

const ICON: Record<Role, typeof Sprout> = { farm: Sprout, factory: Factory, exporter: Building2, buyer: Store, auditor: FlaskConical };

export default async function LoginPage() {
  if (await currentActor()) redirect("/dashboard");
  const actors = listActors().filter((a) => a.email.endsWith("@teatrace.demo"));
  const order: Role[] = ["farm", "factory", "auditor", "exporter", "buyer"];
  actors.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role));

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="contours hidden flex-col justify-between bg-tea-950 p-10 text-white lg:flex">
        <Logo dark />
        <div>
          <p className="font-display text-4xl leading-tight font-semibold">
            One record, shared by everyone who touches the batch, <span className="text-gold-300 italic">owned by none of them.</span>
          </p>
          <p className="mt-4 max-w-md text-white/60">Sign in as any business in the demo supply chain and record the next step. Every step is anchored on Cardano.</p>
        </div>
        <p className="text-xs text-white/40">UniHack 2026 · Cardano testnet</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden">
            <Logo />
          </div>
          <h1 className="mt-8 font-display text-3xl font-semibold text-tea-950 lg:mt-0">Sign in to TeaTrace</h1>
          <p className="mt-1 text-sm text-tea-900/60">For growers, factories, exporters, labs and buyers.</p>

          {actors.length > 0 && (
            <div className="mt-8">
              <p className="label">Demo accounts, one click</p>
              <div className="grid gap-2">
                {actors.map((a) => {
                  const Icon = ICON[a.role];
                  return (
                    <QuickLogin key={a.id} email={a.email}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tea-800 text-gold-200">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-tea-950">{a.org}</span>
                        <span className="block text-xs text-tea-900/60">
                          {roleLabel(a.role)} · {a.location}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-tea-900/30 transition group-hover:translate-x-0.5 group-hover:text-tea-700" />
                    </QuickLogin>
                  );
                })}
              </div>
            </div>
          )}

          <div className="my-8 flex items-center gap-3 text-xs text-tea-900/40">
            <span className="h-px flex-1 bg-tea-900/10" /> or with email <span className="h-px flex-1 bg-tea-900/10" />
          </div>
          <LoginForm />
          {actors.length === 0 && (
            <p className="mt-6 rounded-lg bg-gold-100 p-3 text-sm text-gold-600">
              No accounts yet. Run <code className="font-mono">npm run seed:demo</code> to load the demo supply chain.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
