import Link from "next/link";
import { categoryOf } from "@/lib/constants";
import { formatDateTime } from "@/lib/time";
import type { Phase } from "@/lib/meeting";
import { formatAgeRange } from "@/lib/age";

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
  ageMin: number | null;
  ageMax: number | null;
  firstDate: Date | null;
  dateCount: number;
  approvedCount: number;
  phase: Phase;
  recruitEnd: Date;
};

const phaseTone: Record<Phase["key"], string> = {
  recruiting: "bg-brand-50 text-brand-600",
  upcoming: "bg-fill text-ink-2",
  full: "bg-fill text-ink-3",
  closed: "bg-fill text-ink-3",
  confirmed: "bg-emerald-50 text-emerald-600",
  canceled: "bg-red-50 text-red-500",
  done: "bg-fill text-ink-3",
};

export function PhaseChip({ phase }: { phase: Phase }) {
  return <span className={`chip ${phaseTone[phase.key]}`}>{phase.label}</span>;
}

export function ModeChip({ mode }: { mode: "OFFLINE" | "ONLINE" }) {
  return <span className="chip bg-fill text-ink-2">{mode === "ONLINE" ? "온라인" : "오프라인"}</span>;
}

export function MeetingCard({ m }: { m: MeetingCardData }) {
  const cat = categoryOf(m.category);
  const dim = ["closed", "canceled", "done", "full"].includes(m.phase.key);
  const left = m.maxMembers - m.approvedCount;
  return (
    <Link href={`/meetings/${m.id}`} className={`-mx-2 flex gap-4 rounded-3xl px-2 py-4 transition active:scale-[0.98] active:bg-fill-2 ${dim ? "opacity-55" : ""}`}>
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-fill text-[28px]">{cat.emoji}</div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-1">
          <PhaseChip phase={m.phase} />
          <ModeChip mode={m.mode} />
          {formatAgeRange(m.ageMin, m.ageMax) && <span className="chip bg-fill text-ink-2">{formatAgeRange(m.ageMin, m.ageMax)}</span>}
        </div>
        <h3 className="line-clamp-2 text-[17px] font-bold leading-snug text-ink">{m.title}</h3>
        <p className="mt-1 truncate text-[14px] text-ink-3">
          {m.firstDate ? formatDateTime(m.firstDate) : "날짜 미정"}
          {m.dateCount > 1 && ` 외 ${m.dateCount - 1}회`}
          {" · "}
          {m.mode === "ONLINE" ? m.onlinePlatform : `${m.region ?? ""} ${m.placeName ?? ""}`}
        </p>
        <p className="mt-1.5 text-[13px] font-medium text-ink-2">
          <span className="text-brand-600">{m.approvedCount}명</span>
          <span className="text-ink-3"> / {m.maxMembers}명</span>
          {m.phase.key === "recruiting" && left > 0 && left <= 2 && <span className="ml-1.5 text-red-500">{left}자리 남음</span>}
          {m.approvedCount < m.minMembers && m.phase.key === "recruiting" && (
            <span className="ml-1.5 text-ink-3">· {m.minMembers - m.approvedCount}명 더 모이면 확정</span>
          )}
        </p>
      </div>
    </Link>
  );
}
