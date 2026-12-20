import Link from "next/link";
import { db } from "@/lib/db";
import { CATEGORIES, REGIONS } from "@/lib/constants";
import { meetingPhase, sweepExpiredMeetings } from "@/lib/meeting";
import { FeaturedCard, MeetingCard, type MeetingCardData } from "@/components/MeetingCard";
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

  const filtered = Boolean(sp.mode || sp.cat || sp.region || sp.q || sp.all);
  const recruiting = meetings.filter((m) => m.phase.key === "recruiting");
  const featured = [...recruiting].sort((a, b) => a.recruitEnd.getTime() - b.recruitEnd.getTime()).slice(0, 6);
  const tile = (active: boolean) =>
    `flex flex-col items-center justify-center gap-1.5 rounded-2xl py-3 text-[12px] font-semibold transition active:scale-[0.97] ${active ? "ring-2 ring-ink" : ""}`;

  return (
    <div className="space-y-7">
      {!filtered && (
        <section className="relative mt-3 overflow-hidden rounded-3xl p-6 text-white shadow-float" style={{ background: "linear-gradient(135deg, #1b1d24 0%, #2a3463 100%)" }}>
          <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full opacity-40 blur-2xl" style={{ background: "#6f7fd6" }} />
          <div className="absolute -bottom-16 left-10 h-40 w-40 rounded-full opacity-25 blur-2xl" style={{ background: "#d79a86" }} />
          <div className="relative">
            <p className="text-[12px] font-medium text-white/60">우리 지금 만나</p>
            <h1 className="mt-2 text-[23px] font-semibold leading-[1.38] tracking-[-0.03em]">
              취향이 맞는 사람과
              <br />
              오늘, 가볍게 만나요
            </h1>
            <div className="mt-5 flex items-center justify-between">
              <p className="text-[13px] text-white/70">
                지금 모집 중 <b className="font-semibold text-white">{recruiting.length}</b>개
              </p>
              <Link href="/meetings/new" className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-ink">
                모임 열기
              </Link>
            </div>
          </div>
        </section>
      )}

      <form action="/" className={`relative ${filtered ? "mt-4" : ""}`}>
        {sp.mode && <input type="hidden" name="mode" value={sp.mode} />}
        {sp.cat && <input type="hidden" name="cat" value={sp.cat} />}
        {sp.region && <input type="hidden" name="region" value={sp.region} />}
        <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
        <input name="q" defaultValue={sp.q} placeholder="어떤 모임을 찾고 있나요?" className="input rounded-2xl border-transparent bg-white py-3.5 pl-11 shadow-card" />
      </form>

      <section>
        <h2 className="mb-3 text-[16px] font-semibold tracking-tight">주제별로 둘러보기</h2>
        <div className="grid grid-cols-4 gap-2">
          <Link href={qs({ cat: undefined })} className={`${tile(!sp.cat)} bg-white text-ink shadow-card`}>
            <Icon name="sparkle" size={22} strokeWidth={1.5} />
            전체
          </Link>
          {CATEGORIES.map((c) => (
            <Link key={c.value} href={qs({ cat: c.value })} className={tile(sp.cat === c.value)} style={{ background: c.soft, color: c.ink }}>
              <Icon name={c.value} size={22} strokeWidth={1.5} />
              <span className="max-w-full truncate px-1">{c.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {!filtered && featured.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-[16px] font-semibold tracking-tight">곧 마감되는 모임</h2>
            <span className="text-[12px] text-ink-3">서두르세요</span>
          </div>
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2">
            {featured.map((m) => (
              <FeaturedCard key={m.id} m={m} />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[16px] font-semibold tracking-tight">
            {sp.all ? "모든 모임" : "모집 중인 모임"}
            <span className="ml-1.5 font-medium text-brand-500">{meetings.length}</span>
          </h2>
          <Link href={qs({ all: sp.all ? undefined : "1" })} className="text-[12px] text-ink-3">
            {sp.all ? "진행 예정만" : "지난 모임 포함"}
          </Link>
        </div>

        <div className="mb-3 flex items-center gap-2">
          <div className="flex rounded-full bg-white p-1 shadow-card">
            {[
              { v: undefined, l: "전체" },
              { v: "OFFLINE", l: "오프라인" },
              { v: "ONLINE", l: "온라인" },
            ].map((t) => (
              <Link
                key={t.l}
                href={qs({ mode: t.v, region: t.v === "ONLINE" ? undefined : sp.region })}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${sp.mode === t.v ? "bg-ink text-white" : "text-ink-3"}`}
              >
                {t.l}
              </Link>
            ))}
          </div>
        </div>
        {sp.mode !== "ONLINE" && (
          <div className="no-scrollbar -mx-5 mb-4 flex gap-1.5 overflow-x-auto px-5">
            {[undefined, ...REGIONS].map((r) => (
              <Link
                key={r ?? "all"}
                href={qs({ region: r })}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-medium ${sp.region === r ? "bg-brand-500 text-white" : "bg-white text-ink-2 shadow-card"}`}
              >
                {r ?? "전국"}
              </Link>
            ))}
          </div>
        )}

        <div className="space-y-2.5">
          {meetings.map((m) => (
            <MeetingCard key={m.id} m={m} />
          ))}
          {meetings.length === 0 && (
            <div className="rounded-2xl bg-white py-14 text-center shadow-card">
              <Icon name="sparkle" size={28} strokeWidth={1.3} className="mx-auto text-ink-4" />
              <p className="mt-3 text-[15px] font-semibold">아직 열린 모임이 없어요</p>
              <p className="mt-1 text-[13px] text-ink-3">첫 모임을 열어 보세요</p>
            </div>
          )}
        </div>
      </section>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md bg-gradient-to-t from-page via-page/90 to-transparent px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-10">
        <Link href="/meetings/new" className="btn-primary pointer-events-auto w-full rounded-2xl py-3.5 shadow-float">
          <Icon name="plus" size={18} strokeWidth={2} />
          모임 만들기
        </Link>
      </div>
    </div>
  );
}
