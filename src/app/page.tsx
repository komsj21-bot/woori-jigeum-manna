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

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-gradient-to-br from-brand-500 to-orange-400 p-5 text-white">
        <p className="text-sm opacity-90">혼자보다 함께</p>
        <h1 className="mt-1 text-2xl font-extrabold leading-tight">
          우리 지금 만나 👋
        </h1>
        <p className="mt-1 text-sm opacity-90">독서, 등산, 스터디, 와인, 전시회, 운동… 가까운 모임을 찾아보세요.</p>
      </section>

      <form action="/" className="flex gap-2">
        {sp.mode && <input type="hidden" name="mode" value={sp.mode} />}
        {sp.cat && <input type="hidden" name="cat" value={sp.cat} />}
        {sp.region && <input type="hidden" name="region" value={sp.region} />}
        <input name="q" defaultValue={sp.q} placeholder="모임 검색" className="input" />
        <button className="btn-outline shrink-0">검색</button>
      </form>

      <div className="flex gap-2">
        {[
          { v: undefined, l: "전체" },
          { v: "OFFLINE", l: "오프라인" },
          { v: "ONLINE", l: "온라인" },
        ].map((t) => (
          <Link
            key={t.l}
            href={qs({ mode: t.v, region: t.v === "ONLINE" ? undefined : sp.region })}
            className={`flex-1 rounded-xl py-2 text-center text-sm font-semibold ${sp.mode === t.v ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}
          >
            {t.l}
          </Link>
        ))}
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <Link href={qs({ cat: undefined })} className={`chip shrink-0 px-3 py-1.5 text-sm ${!sp.cat ? "bg-brand-500 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}>
          전체
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.value}
            href={qs({ cat: c.value })}
            className={`chip shrink-0 px-3 py-1.5 text-sm ${sp.cat === c.value ? "bg-brand-500 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}
          >
            {c.emoji} {c.label}
          </Link>
        ))}
      </div>

      {sp.mode !== "ONLINE" && (
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 text-xs [scrollbar-width:none]">
          <Link href={qs({ region: undefined })} className={`shrink-0 rounded-full px-2.5 py-1 ${!sp.region ? "bg-stone-800 text-white" : "bg-stone-200/70 text-stone-600"}`}>
            전국
          </Link>
          {REGIONS.map((r) => (
            <Link key={r} href={qs({ region: r })} className={`shrink-0 rounded-full px-2.5 py-1 ${sp.region === r ? "bg-stone-800 text-white" : "bg-stone-200/70 text-stone-600"}`}>
              {r}
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-stone-500">
        <span>{meetings.length}개의 모임</span>
        <Link href={qs({ all: sp.all ? undefined : "1" })} className="underline-offset-2 hover:underline">
          {sp.all ? "진행 예정만 보기" : "지난·취소 모임도 보기"}
        </Link>
      </div>

      <div className="space-y-3">
        {meetings.map((m) => (
          <MeetingCard key={m.id} m={m} />
        ))}
        {meetings.length === 0 && (
          <div className="card py-10 text-center text-stone-500">
            <p className="text-3xl">🌱</p>
            <p className="mt-2">아직 모임이 없어요.</p>
            <p className="text-sm">첫 모임을 열어 보세요!</p>
          </div>
        )}
      </div>

      <Link
        href="/meetings/new"
        className="fixed bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-brand-500 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-brand-500/30 hover:bg-brand-600"
      >
        ＋ 모임 만들기
      </Link>
    </div>
  );
}
