import Link from "next/link";
import { db } from "@/lib/db";
import { CATEGORIES, REGIONS } from "@/lib/constants";
import { meetingPhase, sweepExpiredMeetings } from "@/lib/meeting";
import { MeetingCard, type MeetingCardData } from "@/components/MeetingCard";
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
    `shrink-0 rounded-full px-3.5 py-2 text-[14px] font-semibold transition ${active ? "bg-ink text-white" : "bg-fill text-ink-2"}`;

  return (
    <div>
      <section className="pb-5 pt-4">
        <h1 className="text-[26px] font-bold leading-[1.35] tracking-tight">
          함께할 사람,
          <br />
          지금 만나요
        </h1>
        <p className="mt-2 text-[15px] text-ink-3">독서, 등산, 스터디, 와인, 전시회, 운동까지</p>
      </section>

      <form action="/" className="relative mb-4">
        {sp.mode && <input type="hidden" name="mode" value={sp.mode} />}
        {sp.cat && <input type="hidden" name="cat" value={sp.cat} />}
        {sp.region && <input type="hidden" name="region" value={sp.region} />}
        <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8b95a1" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input name="q" defaultValue={sp.q} placeholder="어떤 모임을 찾으세요?" className="input pl-11" />
      </form>

      <div className="mb-3 flex rounded-2xl bg-fill p-1">
        {[
          { v: undefined, l: "전체" },
          { v: "OFFLINE", l: "오프라인" },
          { v: "ONLINE", l: "온라인" },
        ].map((t) => (
          <Link
            key={t.l}
            href={qs({ mode: t.v, region: t.v === "ONLINE" ? undefined : sp.region })}
            className={`flex-1 rounded-xl py-2.5 text-center text-[15px] font-semibold transition ${sp.mode === t.v ? "bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08)]" : "text-ink-3"}`}
          >
            {t.l}
          </Link>
        ))}
      </div>

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1">
        <Link href={qs({ cat: undefined })} className={chip(!sp.cat)}>
          전체
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c.value} href={qs({ cat: c.value })} className={chip(sp.cat === c.value)}>
            {c.emoji} {c.label}
          </Link>
        ))}
      </div>

      {sp.mode !== "ONLINE" && (
        <div className="no-scrollbar -mx-5 mt-1 flex gap-1 overflow-x-auto px-5 py-1">
          {[undefined, ...REGIONS].map((r) => (
            <Link
              key={r ?? "all"}
              href={qs({ region: r })}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[13px] font-medium ${sp.region === r ? "text-brand-600" : "text-ink-3"}`}
            >
              {r ?? "전국"}
            </Link>
          ))}
        </div>
      )}

      <div className="divider mt-4" />

      <div className="flex items-center justify-between pb-1 pt-6">
        <h2 className="text-[19px] font-bold">
          {sp.all ? "모든 모임" : "모집 중인 모임"} <span className="text-brand-500">{meetings.length}</span>
        </h2>
        <Link href={qs({ all: sp.all ? undefined : "1" })} className="text-[14px] text-ink-3">
          {sp.all ? "진행 예정만" : "지난 모임 포함"}
        </Link>
      </div>

      <div>
        {meetings.map((m) => (
          <MeetingCard key={m.id} m={m} />
        ))}
        {meetings.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-[40px]">🌱</p>
            <p className="mt-3 text-[17px] font-bold">아직 모임이 없어요</p>
            <p className="mt-1 text-[15px] text-ink-3">첫 모임을 열어 보세요</p>
          </div>
        )}
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md bg-gradient-to-t from-white via-white/90 to-transparent px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-8">
        <Link href="/meetings/new" className="btn-primary pointer-events-auto w-full py-4 text-[17px]">
          모임 만들기
        </Link>
      </div>
    </div>
  );
}
