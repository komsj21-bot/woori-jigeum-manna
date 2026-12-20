import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { meetingPhase } from "@/lib/meeting";
import { Avatar } from "@/components/Avatar";
import { MeetingCard, type MeetingCardData } from "@/components/MeetingCard";

export default async function MyPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/me");
  const { tab = "joined" } = await searchParams;

  const parts = await db.participation.findMany({
    where:
      tab === "hosted"
        ? { userId: user.id, meeting: { hostId: user.id } }
        : { userId: user.id, status: { in: ["APPROVED", "PENDING"] }, meeting: { hostId: { not: user.id } } },
    orderBy: { createdAt: "desc" },
    include: {
      meeting: {
        include: {
          dates: { orderBy: { startsAt: "asc" }, select: { startsAt: true } },
          _count: { select: { participations: { where: { status: "APPROVED" } } } },
        },
      },
    },
  });
  const now = new Date();
  const meetings: (MeetingCardData & { pending: boolean })[] = parts.map(({ meeting: m, status }) => {
    const upcoming = m.dates.find((d) => d.startsAt >= now) ?? m.dates[0];
    return {
      ...m,
      firstDate: upcoming?.startsAt ?? null,
      dateCount: m.dates.length,
      approvedCount: m._count.participations,
      phase: meetingPhase({ ...m, lastDate: m.dates[m.dates.length - 1]?.startsAt }, m._count.participations, now),
      pending: status === "PENDING",
    };
  });

  return (
    <div>
      <section className="flex items-center gap-4 pb-6 pt-4">
        <Avatar src={user.profileImage} name={user.nickname} size={60} />
        <div className="min-w-0 flex-1">
          <p className="text-[22px] font-bold">{user.nickname}</p>
          <p className="truncate text-[14px] text-ink-3">
            {user.gender ? (user.gender === "MALE" ? "남성" : "여성") : "성별 미설정"}
            {user.birthYear && ` · ${user.birthYear}년생`}
            {user.bio && ` · ${user.bio}`}
          </p>
        </div>
        <Link href="/me/profile" className="rounded-xl bg-fill px-3.5 py-2 text-[14px] font-semibold text-ink-2">
          수정
        </Link>
      </section>

      {!user.talkMessageAllowed && (
        <p className="mb-5 rounded-2xl bg-brand-50 px-4 py-3.5 text-[14px] leading-relaxed text-brand-600">
          카톡 알림을 받으려면 로그아웃 후 다시 로그인하면서 &lsquo;카카오톡 메시지 전송&rsquo;에 동의해 주세요.
        </p>
      )}

      <div className="divider" />

      <div className="mt-6 flex rounded-2xl bg-fill p-1">
        {[
          ["joined", "참가한 모임"],
          ["hosted", "내가 연 모임"],
        ].map(([v, l]) => (
          <Link
            key={v}
            href={`/me?tab=${v}`}
            className={`flex-1 rounded-xl py-2.5 text-center text-[15px] font-semibold ${tab === v ? "bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08)]" : "text-ink-3"}`}
          >
            {l}
          </Link>
        ))}
      </div>

      <div className="mt-2">
        {meetings.map((m) => (
          <div key={m.id} className="relative">
            {m.pending && <span className="chip absolute right-0 top-4 z-10 bg-fill text-ink-2">승인 대기</span>}
            <MeetingCard m={m} />
          </div>
        ))}
        {meetings.length === 0 && <p className="py-14 text-center text-[15px] text-ink-3">아직 모임이 없어요</p>}
      </div>

      <div className="mt-10 border-t border-fill pt-6 text-center">
        <form action="/api/auth/logout" method="post">
          <button className="text-[14px] text-ink-3">로그아웃</button>
        </form>
        <p className="mt-2 text-[12px] text-ink-4">회원번호 {user.kakaoId}</p>
      </div>
    </div>
  );
}
