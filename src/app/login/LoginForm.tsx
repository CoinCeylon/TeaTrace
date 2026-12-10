"use client";

import { useActionState } from "react";
import { loginAction, type FormState } from "@/app/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@company.lk" />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function QuickLogin({ email, children }: { email: string; children: React.ReactNode }) {
  const [, action, pending] = useActionState<FormState, FormData>(loginAction, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="password" value="demo1234" />
      <button
        disabled={pending}
        className="group flex w-full items-center gap-3 rounded-xl border border-tea-900/10 bg-white p-3 text-left transition hover:border-tea-400 hover:shadow-md disabled:opacity-60"
      >
        {children}
      </button>
    </form>
  );
}
