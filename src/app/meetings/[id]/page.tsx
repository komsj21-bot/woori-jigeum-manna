import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { categoryOf } from "@/lib/constants";
import { formatDate, formatDateTime, formatTime, sameKstDay } from "@/lib/time";
import { isJoinOpen, meetingPhase } from "@/lib/meeting";
import { Avatar } from "@/components/Avatar";
import { PhaseChip } from "@/components/MeetingCard";
import {
  CancelMeetingForm,
  ConfirmButton,
  DecideButtons,
  JoinForm,
  LeaveButton,
  ReportButton,
} from "@/components/ActionButtons";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const m = await db.meeting.findUnique({ where: { id }, select: { title: true, description: true, isHidden: true } });
  if (!m || m.isHidden) return { title: "우리 지금 만나" };
  return { title: `${m.title} | 우리 지금 만나`, description: m.description.slice(0, 100) };
}

export default async function MeetingPage({ params }: Props) {
  const { id } = await params;
  const user = await getCurrentUser();
  const m = await db.meeting.findUnique({
    where: { id },
    include: {
      host: { select: { id: true, nickname: true, profileImage: true, bio: true } },
      dates: { orderBy: { startsAt: "asc" } },
      participations: {
        where: { status: { in: ["APPROVED", "PENDING"] } },
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, nickname: true, profileImage: true, gender: true } } },
      },
    },
  });
  if (!m || (m.isHidden && !isAdmin(user))) notFound();

  const now = new Date();
  const approved = m.participations.filter((p) => p.status === "APPROVED");
  const pending = m.participations.filter((p) => p.status === "PENDING");
  const males = approved.filter((p) => p.user.gender === "MALE").length;
  const females = approved.filter((p) => p.user.gender === "FEMALE").length;
  const lastDate = m.dates[m.dates.length - 1]?.startsAt;
  const phase = meetingPhase({ ...m, lastDate }, approved.length, now);
  const cat = categoryOf(m.category);

  const isHost = user?.id === m.hostId;
  const mine = user ? await db.participation.findUnique({ where: { meetingId_userId: { meetingId: m.id, userId: user.id } } }) : null;
  const isMember = mine?.status === "APPROVED";
  const canSeePrivate = isMember || isHost;
  const joinOpen = isJoinOpen(m, now) && approved.length < m.maxMembers && phase.key !== "done";
  const pct = Math.min(100, Math.round((approved.length / m.maxMembers) * 100));

  return (
    <div className="space-y-3">
      {m.isHidden && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">관리자에 의해 숨김 처리된 모임이에요.</p>}

      <section className="card">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <PhaseChip phase={phase} />
          <span className={`chip ${m.mode === "ONLINE" ? "bg-violet-50 text-violet-700" : "bg-amber-50 text-amber-700"}`}>
            {m.mode === "ONLINE" ? "온라인" : "오프라인"}
          </span>
          <span className="chip bg-stone-100 text-stone-600">
            {cat.emoji} {cat.label}
          </span>
          <span className="chip bg-stone-100 text-stone-600">{m.joinType === "APPROVAL" ? "승인제" : "선착순"}</span>
        </div>
        <h1 className="text-[22px] font-extrabold leading-snug">{m.title}</h1>
        <div className="mt-3 flex items-center gap-2.5">
          <Avatar src={m.host.profileImage} name={m.host.nickname} size={36} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              {m.host.nickname} <span className="font-normal text-stone-400">· 모임장</span>
            </p>
            {m.host.bio && <p className="truncate text-xs text-stone-500">{m.host.bio}</p>}
          </div>
          {user && !isHost && <ReportButton targetType="USER" reportedUserId={m.host.id} meetingId={m.id} />}
        </div>
      </section>

      {m.status === "CANCELED" && (
        <section className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-100">
          <b>취소된 모임이에요.</b>
          {m.cancelReason && <p className="mt-1">사유: {m.cancelReason}</p>}
        </section>
      )}

      <section className="card space-y-3 text-[15px]">
        <Row icon="📅" title={m.dates.length > 1 ? `일정 (${m.dates.length}회)` : "일정"}>
          <ul className="space-y-1">
            {m.dates.map((d, i) => (
              <li key={d.id} className={d.startsAt < now ? "text-stone-400 line-through" : ""}>
                {m.dates.length > 1 && <span className="mr-1 text-stone-400">{i + 1}회</span>}
                {formatDateTime(d.startsAt)}
                {d.endsAt && (sameKstDay(d.startsAt, d.endsAt) ? ` ~ ${formatTime(d.endsAt)}` : ` ~ ${formatDate(d.endsAt)} ${formatTime(d.endsAt)}`)}
                {d.memo && <span className="block text-xs text-stone-500">{d.memo}</span>}
              </li>
            ))}
          </ul>
        </Row>
        {m.mode === "OFFLINE" ? (
          <Row icon="📍" title="장소">
            <p>
              <span className="text-stone-400">{m.region}</span> {m.placeName}
            </p>
            {m.placeAddress && (
              <a
                href={`https://map.naver.com/p/search/${encodeURIComponent(m.placeAddress)}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-brand-600 underline underline-offset-2"
              >
                {m.placeAddress} 지도 보기
              </a>
            )}
          </Row>
        ) : (
          <Row icon="💻" title="온라인">
            <p>{m.onlinePlatform}</p>
            {m.onlineUrl &&
              (canSeePrivate ? (
                <a href={m.onlineUrl} target="_blank" rel="noreferrer" className="break-all text-sm text-brand-600 underline">
                  {m.onlineUrl}
                </a>
              ) : (
                <p className="text-xs text-stone-500">접속 링크는 참가 확정 후 보여요.</p>
              ))}
          </Row>
        )}
        <Row icon="⏰" title="모집 기간">
          {formatDateTime(m.recruitStart)} ~ {formatDateTime(m.recruitEnd)}
        </Row>
        {m.fee && (
          <Row icon="💰" title="참가비">
            {m.fee}
          </Row>
        )}
      </section>

      <section className="card">
        <div className="mb-1 flex items-end justify-between">
          <h2 className="font-bold">
            참가 인원 <span className="text-brand-600">{approved.length}</span>
            <span className="text-stone-400">/{m.maxMembers}명</span>
          </h2>
          <span className="text-xs text-stone-500">
            최소 {m.minMembers}명
            {approved.length < m.minMembers && m.status === "RECRUITING" && ` · ${m.minMembers - approved.length}명 더 필요`}
          </span>
        </div>
        <div className="mb-3 h-2 overflow-hidden rounded-full bg-stone-100">
          <div className={`h-full rounded-full ${approved.length >= m.minMembers ? "bg-emerald-500" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
        </div>
        {m.maleMax !== null && (
          <p className="mb-3 text-sm text-stone-600">
            성비 · 남 <b>{males}</b>/{m.maleMax} · 여 <b>{females}</b>/{m.femaleMax}
          </p>
        )}
        <ul className="space-y-2">
          {approved.map((p) => (
            <li key={p.id} className="flex items-center gap-2.5">
              <Avatar src={p.user.profileImage} name={p.user.nickname} size={30} />
              <span className="flex-1 text-sm">
                {p.user.nickname}
                {p.userId === m.hostId && <span className="ml-1 text-xs text-brand-600">모임장</span>}
              </span>
              {user && p.userId !== user.id && p.userId !== m.hostId && (
                <ReportButton targetType="USER" reportedUserId={p.userId} meetingId={m.id} />
              )}
            </li>
          ))}
        </ul>
        {isHost && pending.length > 0 && (
          <div className="mt-4 border-t border-stone-100 pt-3">
            <h3 className="mb-2 text-sm font-bold">승인 대기 {pending.length}명</h3>
            <ul className="space-y-3">
              {pending.map((p) => (
                <li key={p.id} className="flex items-start gap-2.5">
                  <Avatar src={p.user.profileImage} name={p.user.nickname} size={30} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p>
                      {p.user.nickname}
                      {p.user.gender && <span className="ml-1 text-xs text-stone-400">{p.user.gender === "MALE" ? "남" : "여"}</span>}
                    </p>
                    {p.message && <p className="mt-0.5 whitespace-pre-wrap text-xs text-stone-500">{p.message}</p>}
                  </div>
                  <DecideButtons participationId={p.id} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">모임 소개</h2>
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-stone-700">{m.description}</p>
      </section>

      {canSeePrivate && m.openChatUrl && m.status !== "CANCELED" && (
        <a href={m.openChatUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-kakao py-3.5 font-semibold text-stone-900">
          💬 카톡 오픈채팅방 입장
        </a>
      )}

      {/* 하단 액션 영역 */}
      <section className="space-y-2 pt-1">
        {!user ? (
          m.status !== "CANCELED" && (
            <Link href={`/login?next=/meetings/${m.id}`} className="btn w-full bg-kakao py-3.5 text-base text-stone-900">
              카카오 로그인하고 참가하기
            </Link>
          )
        ) : isHost ? (
          m.status !== "CANCELED" && (
            <>
              {m.status === "RECRUITING" && (
                <>
                  <ConfirmButton meetingId={m.id} ready={approved.length >= m.minMembers} />
                  {approved.length < m.minMembers && (
                    <p className="text-center text-xs text-stone-500">최소 인원 {m.minMembers}명이 모이면 확정할 수 있어요.</p>
                  )}
                </>
              )}
              <Link href={`/meetings/${m.id}/edit`} className="btn-outline w-full">
                모임 수정
              </Link>
              <CancelMeetingForm meetingId={m.id} />
            </>
          )
        ) : mine?.status === "APPROVED" ? (
          m.status !== "CANCELED" && (
            <>
              <p className="text-center text-sm font-semibold text-emerald-700">참가 확정된 모임이에요 🙌</p>
              <LeaveButton meetingId={m.id} pending={false} />
            </>
          )
        ) : mine?.status === "PENDING" ? (
          <>
            <p className="text-center text-sm font-semibold text-sky-700">모임장의 승인을 기다리고 있어요.</p>
            <LeaveButton meetingId={m.id} pending />
          </>
        ) : mine?.status === "REJECTED" ? (
          <p className="text-center text-sm text-stone-500">이 모임에는 참가할 수 없어요.</p>
        ) : joinOpen ? (
          user.isBanned ? (
            <p className="text-center text-sm text-stone-500">이용이 제한된 계정이에요.</p>
          ) : (
            <JoinForm meetingId={m.id} approval={m.joinType === "APPROVAL"} />
          )
        ) : (
          m.status !== "CANCELED" && (
            <button className="btn w-full bg-stone-200 py-3.5 text-stone-500" disabled>
              {phase.key === "upcoming" ? `${formatDateTime(m.recruitStart)} 모집 시작` : approved.length >= m.maxMembers ? "정원이 다 찼어요" : "모집이 끝났어요"}
            </button>
          )
        )}
        {user && !isHost && (
          <div className="pt-2 text-center">
            <ReportButton targetType="MEETING" meetingId={m.id} label="이 모임 신고하기" className="text-sm text-stone-400 underline underline-offset-2 hover:text-red-500" />
          </div>
        )}
      </section>
    </div>
  );
}

function Row({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="text-lg leading-6">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-stone-400">{title}</p>
        <div>{children}</div>
      </div>
    </div>
  );
}
