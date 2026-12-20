import Link from "next/link";
import { formatDateTime } from "@/lib/time";
import type { Phase } from "@/lib/meeting";
import { formatAgeRange } from "@/lib/age";
import { Cover, CategoryPill } from "@/components/Cover";
import { Icon } from "@/components/Icons";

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
  confirmed: "bg-emerald-50 text-emerald-700",
  canceled: "bg-red-50 text-red-600",
  done: "bg-fill text-ink-3",
};

export function PhaseChip({ phase }: { phase: Phase }) {
  return <span className={`chip ${phaseTone[phase.key]}`}>{phase.label}</span>;
}

export function ModeChip({ mode }: { mode: "OFFLINE" | "ONLINE" }) {
  return <span className="chip">{mode === "ONLINE" ? "온라인" : "오프라인"}</span>;
}

function closingSoon(m: MeetingCardData) {
  const left = m.recruitEnd.getTime() - Date.now();
  return m.phase.key === "recruiting" && left > 0 && left < 48 * 3600 * 1000;
}

function where(m: MeetingCardData) {
  return m.mode === "ONLINE" ? (m.onlinePlatform ?? "온라인") : [m.region, m.placeName].filter(Boolean).join(" · ");
}

/** 목록용 가로 카드 */
export function MeetingCard({ m }: { m: MeetingCardData }) {
  const dim = ["closed", "canceled", "done", "full"].includes(m.phase.key);
  const age = formatAgeRange(m.ageMin, m.ageMax);
  const pct = Math.min(100, Math.round((m.approvedCount / m.maxMembers) * 100));
  return (
    <Link
      href={`/meetings/${m.id}`}
      className={`flex gap-3.5 rounded-2xl bg-white p-3 shadow-card transition active:scale-[0.99] ${dim ? "opacity-60" : ""}`}
    >
      <Cover category={m.category} className="h-[92px] w-[92px] shrink-0 rounded-xl" iconSize={56} />
      <div className="min-w-0 flex-1 py-0.5">
        <div className="mb-1 flex flex-wrap items-center gap-1">
          <PhaseChip phase={m.phase} />
          {closingSoon(m) && <span className="chip bg-rose-50 text-rose-600">마감 임박</span>}
          {m.mode === "ONLINE" && <ModeChip mode={m.mode} />}
          {age && <span className="chip">{age}</span>}
        </div>
        <h3 className="line-clamp-1 text-[15px] font-semibold tracking-tight text-ink">{m.title}</h3>
        <p className="mt-0.5 truncate text-[12px] text-ink-3">
          {m.firstDate ? formatDateTime(m.firstDate) : "날짜 미정"}
          {m.dateCount > 1 && ` 외 ${m.dateCount - 1}회`}
        </p>
        <p className="truncate text-[12px] text-ink-3">{where(m)}</p>
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-fill">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
          </div>
          <span className="shrink-0 text-[11px] font-medium text-ink-2">
            {m.approvedCount}/{m.maxMembers}명
          </span>
        </div>
      </div>
    </Link>
  );
}

/** 추천 영역용 세로 카드 */
export function FeaturedCard({ m }: { m: MeetingCardData }) {
  const left = m.maxMembers - m.approvedCount;
  return (
    <Link href={`/meetings/${m.id}`} className="w-[228px] shrink-0 overflow-hidden rounded-2xl bg-white shadow-card transition active:scale-[0.99]">
      <Cover category={m.category} className="h-[128px]" iconSize={72}>
        <div className="absolute bottom-3 left-3 flex gap-1">
          {closingSoon(m) ? (
            <span className="chip bg-white/90 text-rose-600 backdrop-blur">마감 임박</span>
          ) : (
            <span className="chip bg-white/90 text-ink backdrop-blur">{m.mode === "ONLINE" ? "온라인" : (m.region ?? "오프라인")}</span>
          )}
        </div>
      </Cover>
      <div className="p-3.5">
        <CategoryPill category={m.category} />
        <h3 className="mt-1.5 line-clamp-2 min-h-[42px] text-[15px] font-semibold leading-snug tracking-tight">{m.title}</h3>
        <p className="mt-1.5 flex items-center gap-1 text-[12px] text-ink-3">
          <Icon name="calendar" size={13} />
          {m.firstDate ? formatDateTime(m.firstDate) : "날짜 미정"}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-3">
          <Icon name="people" size={13} />
          {m.approvedCount}/{m.maxMembers}명{left > 0 && left <= 3 && <b className="ml-0.5 font-semibold text-rose-600">{left}자리 남음</b>}
        </p>
      </div>
    </Link>
  );
}
