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
    <div className="space-y-4">
      <section className="card flex items-center gap-3">
        <Avatar src={user.profileImage} name={user.nickname} size={52} />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">{user.nickname}</p>
          <p className="truncate text-sm text-stone-500">
            {user.gender ? (user.gender === "MALE" ? "남성" : "여성") : "성별 미설정"}
            {user.bio && ` · ${user.bio}`}
          </p>
        </div>
        <Link href="/me/profile" className="btn-outline px-3 py-1.5 text-sm">
          수정
        </Link>
      </section>

      {!user.talkMessageAllowed && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          카톡 알림을 받으려면 로그아웃 후 다시 로그인할 때 &lsquo;카카오톡 메시지 전송&rsquo;에 동의해 주세요.
        </p>
      )}

      <div className="flex gap-2">
        {[
          ["joined", "참가한 모임"],
          ["hosted", "내가 연 모임"],
        ].map(([v, l]) => (
          <Link
            key={v}
            href={`/me?tab=${v}`}
            className={`flex-1 rounded-xl py-2 text-center text-sm font-semibold ${tab === v ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}
          >
            {l}
          </Link>
        ))}
      </div>

      <div className="space-y-3">
        {meetings.map((m) => (
          <div key={m.id} className="relative">
            {m.pending && <span className="chip absolute right-3 top-3 z-10 bg-sky-50 text-sky-700">승인 대기</span>}
            <MeetingCard m={m} />
          </div>
        ))}
        {meetings.length === 0 && <p className="card py-8 text-center text-sm text-stone-500">아직 모임이 없어요.</p>}
      </div>

      <form action="/api/auth/logout" method="post" className="pt-4 text-center">
        <button className="text-sm text-stone-400 underline underline-offset-2">로그아웃</button>
      </form>
      <p className="text-center text-[11px] text-stone-300">회원번호 {user.kakaoId}</p>
    </div>
  );
}
