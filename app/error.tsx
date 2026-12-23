"use client";

import { useLang } from "@/components/LangProvider";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { copy } = useLang();
  return (
    <section className="desk-page">
      <p className="kicker">{copy.errorKicker}</p>
      <h1 className="mt-2 text-5xl">{copy.errorTitle}</h1>
      <p className="mt-3 max-w-xl text-sm text-muted">{copy.errorLead}</p>
      <button className="btn btn-fill mt-6" onClick={() => reset()}>{copy.retry}</button>
    </section>
  );
}
