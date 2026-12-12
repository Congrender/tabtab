"use client";
import { useState } from "react";
import type { Lang, Track } from "@/lib/types";
import { t, type DictKey } from "@/lib/i18n";
import { useStore, type Device, type Experience } from "@/lib/store";

const TIMES = [10, 20, 30, 60];

function Choice({ selected, onClick, title, desc }: { selected: boolean; onClick: () => void; title: string; desc?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`rounded-lg border p-4 text-left transition-colors ${selected ? "border-accent bg-accent-soft" : "border-line bg-raised hover:border-line-strong"}`}
    >
      <span className="block font-semibold">{title}</span>
      {desc && <span className="mt-1 block text-sm leading-[22px] text-muted">{desc}</span>}
    </button>
  );
}

export default function Onboarding({ lang, tracks }: { lang: Lang; tracks: Track[] }) {
  const setProfile = useStore((s) => s.setProfile);
  const skip = useStore((s) => s.skipOnboarding);
  const [step, setStep] = useState(0);
  const [experience, setExp] = useState<Experience | null>(null);
  const [track, setTrack] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [device, setDevice] = useState<Device | null>(null);

  const steps: { q: DictKey; ok: boolean; body: React.ReactNode }[] = [
    {
      q: "ob_q_exp",
      ok: !!experience,
      body: (["none", "some", "other3d"] as Experience[]).map((e) => (
        <Choice key={e} selected={experience === e} onClick={() => setExp(e)} title={t(lang, e === "none" ? "ob_exp_none" : e === "some" ? "ob_exp_some" : "ob_exp_other")} />
      )),
    },
    {
      q: "ob_q_goal",
      ok: !!track,
      body: tracks.map((tr) => <Choice key={tr.id} selected={track === tr.id} onClick={() => setTrack(tr.id)} title={tr.title[lang]} desc={tr.desc[lang]} />),
    },
    {
      q: "ob_q_time",
      ok: !!minutes,
      body: TIMES.map((m) => <Choice key={m} selected={minutes === m} onClick={() => setMinutes(m)} title={`${m} ${t(lang, "minutes")}`} />),
    },
    {
      q: "ob_q_device",
      ok: !!device,
      body: (["mouse", "laptop", "mac"] as Device[]).map((d) => (
        <Choice key={d} selected={device === d} onClick={() => setDevice(d)} title={t(lang, d === "mouse" ? "ob_dev_mouse" : d === "laptop" ? "ob_dev_laptop" : "ob_dev_mac")} />
      )),
    },
  ];
  const cur = steps[step];
  const last = step === steps.length - 1;

  return (
    <section aria-labelledby="ob-title" className="mx-auto max-w-2xl py-6">
      <h1 id="ob-title" className="text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "ob_title")}</h1>
      <p className="mt-2 text-muted">{t(lang, "ob_sub")}</p>
      <ol className="mt-6 flex gap-2" aria-label={`${step + 1}/${steps.length}`}>
        {steps.map((_, i) => (
          <li key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-sunken"}`} />
        ))}
      </ol>
      <fieldset className="mt-8">
        <legend className="text-[22px] font-bold leading-[30px]">{t(lang, cur.q)}</legend>
        <div role="radiogroup" className="mt-4 grid gap-3 sm:grid-cols-2">{cur.body}</div>
      </fieldset>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className="h-10 rounded-md border border-line px-4 font-medium hover:bg-hover">
            {t(lang, "ob_back")}
          </button>
        )}
        <button
          type="button"
          disabled={!cur.ok}
          onClick={() => {
            if (!last) setStep(step + 1);
            else setProfile({ experience: experience!, track: track!, minutesPerDay: minutes!, device: device! });
          }}
          className="h-10 rounded-md bg-accent px-5 font-semibold text-on-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t(lang, last ? "ob_finish" : "ob_next")}
        </button>
        <span className="ml-auto flex flex-wrap gap-x-4 gap-y-1">
          <button type="button" onClick={() => skip(true)} className="text-sm text-link underline">
            {t(lang, "ob_ref_only")}
          </button>
          <button type="button" onClick={() => skip()} className="text-sm text-link underline">
            {t(lang, "ob_skip")}
          </button>
        </span>
      </div>
    </section>
  );
}
