import Link from "next/link";
import { db } from "@/lib/db";
import { CATEGORIES, REGIONS } from "@/lib/constants";
import { meetingPhase, sweepExpiredMeetings } from "@/lib/meeting";
import { MeetingCard, type MeetingCardData } from "@/components/MeetingCard";
import { Icon } from "@/components/Icons";
import type { Prisma } from "@/generated/prisma/client";

type SP = { mode?: string; cat?: string; region?: string; q?: string; all?: string };

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  await sweepExpiredMeetings();

  const now = new Date();
  const where: Prisma.MeetingWhereInput = { isHidden: false };
  if (sp.mode === "OFFLINE" || sp.mode === "ONLINE") where.mode = sp.mode;
  if (sp.cat) where.category = sp.cat;
  if (sp.region && sp.mode !== "ONLINE") where.region = sp.region;
  if (sp.q) where.OR = [{ title: { contains: sp.q, mode: "insensitive" } }, { description: { contains: sp.q, mode: "insensitive" } }];
  if (!sp.all) {
    where.status = { in: ["RECRUITING", "CONFIRMED"] };
    where.dates = { some: { startsAt: { gte: now } } };
  }

  const rows = await db.meeting.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    take: 60,
    include: {
      dates: { orderBy: { startsAt: "asc" }, select: { startsAt: true } },
      _count: { select: { participations: { where: { status: "APPROVED" } } } },
    },
  });

  const meetings: MeetingCardData[] = rows.map((m) => {
    const upcoming = m.dates.find((d) => d.startsAt >= now) ?? m.dates[0];
    const last = m.dates[m.dates.length - 1];
    return {
      ...m,
      firstDate: upcoming?.startsAt ?? null,
      dateCount: m.dates.length,
      approvedCount: m._count.participations,
      phase: meetingPhase({ ...m, lastDate: last?.startsAt }, m._count.participations, now),
    };
  });
  // 모집 중인 모임을 먼저 보여 줍니다.
  const order = { recruiting: 0, confirmed: 1, upcoming: 2, full: 3, closed: 4, done: 5, canceled: 6 };
  meetings.sort((a, b) => order[a.phase.key] - order[b.phase.key]);

  const qs = (patch: Partial<SP>) => {
    const next = { ...sp, ...patch };
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/?${s}` : "/";
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition ${active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-2"}`;

  return (
    <div>
      <section className="pb-6 pt-7">
        <p className="text-[12px] font-medium tracking-[0.08em] text-brand-500">WOORI JIGEUM MANNA</p>
        <h1 className="mt-2 text-[24px] font-semibold leading-[1.35] tracking-[-0.03em]">
          취향이 맞는 사람과,
          <br />
          지금 만나요
        </h1>
      </section>

      <form action="/" className="relative mb-5">
        {sp.mode && <input type="hidden" name="mode" value={sp.mode} />}
        {sp.cat && <input type="hidden" name="cat" value={sp.cat} />}
        {sp.region && <input type="hidden" name="region" value={sp.region} />}
        <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
        <input name="q" defaultValue={sp.q} placeholder="모임 이름, 내용으로 검색" className="input bg-fill-2 pl-10" />
      </form>

      <div className="mb-4 flex gap-5 border-b border-line">
        {[
          { v: undefined, l: "전체" },
          { v: "OFFLINE", l: "오프라인" },
          { v: "ONLINE", l: "온라인" },
        ].map((t) => (
          <Link
            key={t.l}
            href={qs({ mode: t.v, region: t.v === "ONLINE" ? undefined : sp.region })}
            className={`-mb-px border-b-2 pb-2.5 text-[15px] font-semibold transition ${sp.mode === t.v ? "border-ink text-ink" : "border-transparent text-ink-4"}`}
          >
            {t.l}
          </Link>
        ))}
      </div>

      <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
        <Link href={qs({ cat: undefined })} className={chip(!sp.cat)}>
          전체
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c.value} href={qs({ cat: c.value })} className={chip(sp.cat === c.value)}>
            {c.label}
          </Link>
        ))}
      </div>

      {sp.mode !== "ONLINE" && (
        <div className="no-scrollbar -mx-5 mt-2 flex gap-3 overflow-x-auto px-5 py-1.5">
          {[undefined, ...REGIONS].map((r) => (
            <Link key={r ?? "all"} href={qs({ region: r })} className={`shrink-0 text-[13px] ${sp.region === r ? "font-semibold text-ink underline decoration-brand-500 decoration-2 underline-offset-[6px]" : "text-ink-3"}`}>
              {r ?? "전국"}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6 flex items-baseline justify-between border-b border-ink pb-3">
        <h2 className="text-[15px] font-semibold">
          {sp.all ? "모든 모임" : "모집 중인 모임"}
          <span className="ml-1.5 font-normal text-ink-3">{meetings.length}</span>
        </h2>
        <Link href={qs({ all: sp.all ? undefined : "1" })} className="text-[13px] text-ink-3">
          {sp.all ? "진행 예정만" : "지난 모임 포함"}
        </Link>
      </div>

      <div>
        {meetings.map((m) => (
          <MeetingCard key={m.id} m={m} />
        ))}
        {meetings.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-[15px] font-semibold">아직 열린 모임이 없어요</p>
            <p className="mt-1 text-[13px] text-ink-3">첫 모임을 열어 보세요</p>
          </div>
        )}
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md bg-gradient-to-t from-white via-white/95 to-transparent px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-10">
        <Link href="/meetings/new" className="btn-primary pointer-events-auto w-full py-3.5">
          <Icon name="plus" size={18} strokeWidth={2} />
          모임 만들기
        </Link>
      </div>
    </div>
  );
}
