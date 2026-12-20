import Link from "next/link";
import { categoryOf } from "@/lib/constants";
import { formatDateTime } from "@/lib/time";
import type { Phase } from "@/lib/meeting";
import { formatAgeRange } from "@/lib/age";
import { CategoryBadge } from "@/components/Icons";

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
  recruiting: "border-brand-200 bg-brand-50 text-brand-600",
  upcoming: "text-ink-2",
  full: "text-ink-3",
  closed: "text-ink-3",
  confirmed: "border-ink bg-ink text-white",
  canceled: "border-red-200 text-red-600",
  done: "text-ink-3",
};

export function PhaseChip({ phase }: { phase: Phase }) {
  return <span className={`chip ${phaseTone[phase.key]}`}>{phase.label}</span>;
}

export function ModeChip({ mode }: { mode: "OFFLINE" | "ONLINE" }) {
  return <span className="chip">{mode === "ONLINE" ? "온라인" : "오프라인"}</span>;
}

export function MeetingCard({ m }: { m: MeetingCardData }) {
  const cat = categoryOf(m.category);
  const dim = ["closed", "canceled", "done", "full"].includes(m.phase.key);
  const left = m.maxMembers - m.approvedCount;
  return (
    <Link href={`/meetings/${m.id}`} className={`flex gap-3.5 border-b border-line py-5 transition last:border-0 active:bg-fill-2 ${dim ? "opacity-50" : ""}`}>
      <CategoryBadge value={cat.value} />
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-1">
          <PhaseChip phase={m.phase} />
          <ModeChip mode={m.mode} />
          {formatAgeRange(m.ageMin, m.ageMax) && <span className="chip">{formatAgeRange(m.ageMin, m.ageMax)}</span>}
        </div>
        <h3 className="line-clamp-2 text-[16px] font-semibold leading-snug tracking-tight text-ink">{m.title}</h3>
        <p className="mt-1 truncate text-[13px] text-ink-3">
          {m.firstDate ? formatDateTime(m.firstDate) : "날짜 미정"}
          {m.dateCount > 1 && ` 외 ${m.dateCount - 1}회`}
          {" · "}
          {m.mode === "ONLINE" ? m.onlinePlatform : `${m.region ?? ""} ${m.placeName ?? ""}`}
        </p>
        <p className="mt-2 text-[12px] text-ink-3">
          <span className="font-semibold text-ink">{m.approvedCount}</span>
          <span> / {m.maxMembers}명</span>
          {m.phase.key === "recruiting" && left > 0 && left <= 2 && <span className="ml-1.5 font-medium text-brand-600">{left}자리 남음</span>}
          {m.approvedCount < m.minMembers && m.phase.key === "recruiting" && (
            <span className="ml-1.5 text-ink-3">· {m.minMembers - m.approvedCount}명 더 모이면 확정</span>
          )}
        </p>
      </div>
    </Link>
  );
}
