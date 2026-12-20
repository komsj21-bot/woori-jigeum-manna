import Link from "next/link";
import { categoryOf } from "@/lib/constants";
import { formatDateTime } from "@/lib/time";
import type { Phase } from "@/lib/meeting";

export type MeetingCardData = {
  id: string;
  mode: "OFFLINE" | "ONLINE";
  category: string;
  title: string;
  region: string | null;
  placeName: string | null;
  onlinePlatform: string | null;
  maxMembers: number;
  minMembers: number;
  maleMax: number | null;
  femaleMax: number | null;
  firstDate: Date | null;
  dateCount: number;
  approvedCount: number;
  phase: Phase;
  recruitEnd: Date;
};

const phaseTone: Record<Phase["key"], string> = {
  recruiting: "bg-brand-50 text-brand-700",
  upcoming: "bg-sky-50 text-sky-700",
  full: "bg-stone-100 text-stone-600",
  closed: "bg-stone-100 text-stone-600",
  confirmed: "bg-emerald-50 text-emerald-700",
  canceled: "bg-red-50 text-red-600",
  done: "bg-stone-100 text-stone-500",
};

export function PhaseChip({ phase }: { phase: Phase }) {
  return <span className={`chip ${phaseTone[phase.key]}`}>{phase.label}</span>;
}

export function MeetingCard({ m }: { m: MeetingCardData }) {
  const cat = categoryOf(m.category);
  const pct = Math.min(100, Math.round((m.approvedCount / m.maxMembers) * 100));
  return (
    <Link href={`/meetings/${m.id}`} className="card block transition hover:ring-brand-200 active:scale-[0.99]">
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <PhaseChip phase={m.phase} />
        <span className={`chip ${m.mode === "ONLINE" ? "bg-violet-50 text-violet-700" : "bg-amber-50 text-amber-700"}`}>
          {m.mode === "ONLINE" ? "온라인" : "오프라인"}
        </span>
        <span className="chip bg-stone-100 text-stone-600">
          {cat.emoji} {cat.label}
        </span>
      </div>
      <h3 className="line-clamp-2 text-[17px] font-bold leading-snug">{m.title}</h3>
      <dl className="mt-2 space-y-1 text-sm text-stone-600">
        <div className="flex gap-1.5">
          <dt>📅</dt>
          <dd>
            {m.firstDate ? formatDateTime(m.firstDate) : "날짜 미정"}
            {m.dateCount > 1 && <span className="ml-1 text-stone-400">외 {m.dateCount - 1}회</span>}
          </dd>
        </div>
        <div className="flex gap-1.5">
          <dt>{m.mode === "ONLINE" ? "💻" : "📍"}</dt>
          <dd className="truncate">
            {m.mode === "ONLINE" ? m.onlinePlatform : `${m.region ?? ""} · ${m.placeName ?? ""}`}
          </dd>
        </div>
      </dl>
      <div className="mt-3">
        <div className="mb-1 flex justify-between text-xs text-stone-500">
          <span>
            <b className="text-stone-800">{m.approvedCount}</b>/{m.maxMembers}명 · 최소 {m.minMembers}명
            {m.maleMax !== null && ` · 남${m.maleMax} 여${m.femaleMax}`}
          </span>
          <span>~{formatDateTime(m.recruitEnd)} 모집</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
          <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </Link>
  );
}
