import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { formatDate, formatDateTime, formatTime, sameKstDay } from "@/lib/time";
import { isJoinOpen, meetingPhase } from "@/lib/meeting";
import { ageOf, formatAgeRange } from "@/lib/age";
import { Icon } from "@/components/Icons";
import { Cover, CategoryPill } from "@/components/Cover";
import { Avatar } from "@/components/Avatar";
import { ModeChip, PhaseChip } from "@/components/MeetingCard";
import {
  BottomBar,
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
        include: { user: { select: { id: true, nickname: true, profileImage: true, gender: true, birthYear: true } } },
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
  
  const isHost = user?.id === m.hostId;
  const mine = user ? await db.participation.findUnique({ where: { meetingId_userId: { meetingId: m.id, userId: user.id } } }) : null;
  const isMember = mine?.status === "APPROVED";
  const canSeePrivate = isMember || isHost;
  const joinOpen = isJoinOpen(m, now) && approved.length < m.maxMembers && phase.key !== "done";
  const pct = Math.min(100, Math.round((approved.length / m.maxMembers) * 100));

  const genderLabel = (g: string | null) => (g === "MALE" ? "남" : g === "FEMALE" ? "여" : null);
  const ageRange = formatAgeRange(m.ageMin, m.ageMax);

  return (
    <div className="space-y-3">
      {/* 커버 */}
      <Cover category={m.category} className="-mx-5 -mt-1 h-[220px]" iconSize={110}>
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/10 to-transparent" />
      </Cover>

      {m.isHidden && <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">관리자에 의해 숨김 처리된 모임이에요.</p>}

      {/* 상단 */}
      <section className="card relative -mt-16 rounded-3xl p-6">
        <div className="flex flex-wrap items-center gap-1">
          <CategoryPill category={m.category} />
          <PhaseChip phase={phase} />
          <ModeChip mode={m.mode} />
          <span className="chip">{m.joinType === "APPROVAL" ? "승인제" : "선착순"}</span>
          {ageRange && <span className="chip">{ageRange}</span>}
        </div>
        <h1 className="mt-3 text-[22px] font-semibold leading-[1.4] tracking-[-0.03em]">{m.title}</h1>
        <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
          <Avatar src={m.host.profileImage} name={m.host.nickname} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">{m.host.nickname}</p>
            <p className="truncate text-[13px] text-ink-3">{m.host.bio ?? "모임장"}</p>
          </div>
          {user && !isHost && <ReportButton targetType="USER" reportedUserId={m.host.id} meetingId={m.id} />}
        </div>
      </section>

      {m.status === "CANCELED" && (
        <div className="rounded-2xl bg-red-50 px-5 py-4">
          <p className="text-[14px] font-semibold text-red-600">취소된 모임이에요</p>
          {m.cancelReason && <p className="mt-0.5 text-[13px] text-ink-3">{m.cancelReason}</p>}
        </div>
      )}

      {/* 일정, 장소 */}
      <section className="card space-y-5">
        <div>
          <h2 className="mb-3 text-[16px] font-semibold">
            일정{m.dates.length > 1 && <span className="ml-1 text-brand-500">{m.dates.length}회</span>}
          </h2>
          <ul className="rounded-xl bg-fill-2 px-4">
            {m.dates.map((d, i) => (
              <li key={d.id} className={`flex items-center gap-3 border-b border-line py-3 last:border-0 ${d.startsAt < now ? "opacity-40" : ""}`}>
                {m.dates.length > 1 && <span className="w-8 shrink-0 text-[12px] font-medium tabular-nums text-ink-3">{String(i + 1).padStart(2, "0")}</span>}
                <div className="min-w-0">
                  <p className="text-[15px] font-medium tabular-nums">
                    {formatDate(d.startsAt)} {formatTime(d.startsAt)}
                    {d.endsAt && (sameKstDay(d.startsAt, d.endsAt) ? ` ~ ${formatTime(d.endsAt)}` : ` ~ ${formatDate(d.endsAt)} ${formatTime(d.endsAt)}`)}
                  </p>
                  {d.memo && <p className="mt-0.5 text-[13px] text-ink-3">{d.memo}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <dl className="space-y-4 border-t border-line pt-5 text-[14px]">
          {m.mode === "OFFLINE" ? (
            <Info label="장소">
              <p className="font-semibold">{m.placeName}</p>
              <p className="text-ink-3">
                {m.region}
                {m.placeAddress && ` · ${m.placeAddress}`}
              </p>
              {m.placeAddress && (
                <a href={`https://map.naver.com/p/search/${encodeURIComponent(m.placeAddress)}`} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[13px] font-medium text-brand-500 underline underline-offset-4">
                  지도 보기
                </a>
              )}
            </Info>
          ) : (
            <Info label="온라인">
              <p className="font-semibold">{m.onlinePlatform}</p>
              {m.onlineUrl &&
                (canSeePrivate ? (
                  <a href={m.onlineUrl} target="_blank" rel="noreferrer" className="break-all text-[13px] font-medium text-brand-500 underline underline-offset-4">
                    접속 링크 열기
                  </a>
                ) : (
                  <p className="text-[14px] text-ink-3">접속 링크는 참가가 확정되면 보여요</p>
                ))}
            </Info>
          )}
          {ageRange && <Info label="나이">{ageRange}</Info>}
          <Info label="모집 기간">
            {formatDateTime(m.recruitStart)} ~ {formatDateTime(m.recruitEnd)}
          </Info>
          {m.fee && <Info label="참가비">{m.fee}</Info>}
        </dl>
      </section>

      {/* 참가 인원 */}
      <section className="card">
        <div className="flex items-end justify-between">
          <h2 className="text-[16px] font-semibold">
            참가 인원 <span className="text-brand-500">{approved.length}</span>
            <span className="font-normal text-ink-3"> / {m.maxMembers}</span>
          </h2>
          <span className="text-[13px] text-ink-3">최소 {m.minMembers}명</span>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-fill">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-ink-3">
          {approved.length < m.minMembers && m.status === "RECRUITING"
            ? `${m.minMembers - approved.length}명 더 모이면 모임을 확정할 수 있어요`
            : approved.length >= m.maxMembers
              ? "정원이 다 찼어요"
              : `${m.maxMembers - approved.length}자리 남았어요`}
          {m.maleMax !== null && ` · 남 ${males}/${m.maleMax} · 여 ${females}/${m.femaleMax}`}
        </p>

        <ul className="mt-4">
          {approved.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2.5">
              <Avatar src={p.user.profileImage} name={p.user.nickname} size={36} />
              <span className="flex-1 text-[15px] font-medium">
                {p.user.nickname}
                {p.userId === m.hostId && <span className="ml-1.5 rounded border border-line px-1 py-px text-[11px] font-medium text-ink-3">모임장</span>}
              </span>
              {user && p.userId !== user.id && p.userId !== m.hostId && <ReportButton targetType="USER" reportedUserId={p.userId} meetingId={m.id} />}
            </li>
          ))}
        </ul>

        {isHost && pending.length > 0 && (
          <div className="mt-5 rounded-xl border border-brand-200 bg-brand-50/50 px-4 py-3">
            <h3 className="mb-1 text-[14px] font-semibold">
              승인 대기 <span className="text-brand-500">{pending.length}</span>
            </h3>
            <ul>
              {pending.map((p) => (
                <li key={p.id} className="flex items-start gap-3 py-2.5">
                  <Avatar src={p.user.profileImage} name={p.user.nickname} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium">
                      {p.user.nickname}
                      <span className="ml-1 text-[13px] text-ink-3">
                        {[genderLabel(p.user.gender), p.user.birthYear ? `${ageOf(p.user.birthYear)}세` : null].filter(Boolean).join(" · ")}
                      </span>
                    </p>
                    {p.message && <p className="mt-0.5 whitespace-pre-wrap text-[13px] text-ink-2">{p.message}</p>}
                  </div>
                  <DecideButtons participationId={p.id} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 소개 */}
      <section className="card">
        <h2 className="mb-3 text-[16px] font-semibold">모임 소개</h2>
        <p className="whitespace-pre-wrap text-[15px] leading-[1.75] text-ink-2">{m.description}</p>
      </section>

      {/* 모임장/참가자 관리 */}
      {m.status !== "CANCELED" && (isHost || mine?.status === "APPROVED" || mine?.status === "PENDING") && (
        <>
          <section className="card space-y-2">
            <h2 className="mb-3 text-[16px] font-semibold">{isHost ? "모임 관리" : "내 참가"}</h2>
            {isHost ? (
              <>
                <Link href={`/meetings/${m.id}/edit`} className="btn-outline w-full">
                  모임 정보 수정하기
                </Link>
                <CancelMeetingForm meetingId={m.id} />
              </>
            ) : (
              <LeaveButton meetingId={m.id} pending={mine?.status === "PENDING"} />
            )}
          </section>
        </>
      )}

      {user && !isHost && (
        <div className="pb-4 pt-2 text-center">
          <ReportButton targetType="MEETING" meetingId={m.id} label="이 모임 신고하기" className="text-[13px] text-ink-4 underline underline-offset-4" />
        </div>
      )}

      {/* 하단 고정 버튼 */}
      <BottomBar>
        {!user ? (
          m.status === "CANCELED" ? (
            <Disabled>취소된 모임이에요</Disabled>
          ) : (
            <Link href={`/login?next=/meetings/${m.id}`} className="btn w-full bg-kakao py-3.5 text-ink">
              카카오로 로그인하고 참가하기
            </Link>
          )
        ) : m.status === "CANCELED" ? (
          <Disabled>취소된 모임이에요</Disabled>
        ) : isHost ? (
          m.status === "RECRUITING" ? (
            approved.length >= m.minMembers ? (
              <ConfirmButton meetingId={m.id} />
            ) : (
              <Disabled>{m.minMembers - approved.length}명 더 모이면 확정할 수 있어요</Disabled>
            )
          ) : m.openChatUrl ? (
            <OpenChat url={m.openChatUrl} />
          ) : (
            <Disabled>확정된 모임이에요</Disabled>
          )
        ) : mine?.status === "APPROVED" ? (
          m.openChatUrl ? <OpenChat url={m.openChatUrl} /> : <Disabled>참가가 확정됐어요</Disabled>
        ) : mine?.status === "PENDING" ? (
          <Disabled>모임장의 승인을 기다리고 있어요</Disabled>
        ) : mine?.status === "REJECTED" ? (
          <Disabled>이 모임에는 참가할 수 없어요</Disabled>
        ) : joinOpen ? (
          user.isBanned ? <Disabled>이용이 제한된 계정이에요</Disabled> : <JoinForm meetingId={m.id} approval={m.joinType === "APPROVAL"} />
        ) : (
          <Disabled>
            {phase.key === "upcoming" ? `${formatDateTime(m.recruitStart)}에 모집을 시작해요` : approved.length >= m.maxMembers ? "정원이 다 찼어요" : "모집이 끝났어요"}
          </Disabled>
        )}
      </BottomBar>
    </div>
  );
}

const INFO_ICON: Record<string, string> = { 장소: "pin", 온라인: "monitor", 나이: "people", "모집 기간": "clock", 참가비: "won" };

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-fill text-ink-2">
        <Icon name={INFO_ICON[label] ?? "sparkle"} size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-[12px] text-ink-3">{label}</dt>
        <dd className="mt-0.5">{children}</dd>
      </div>
    </div>
  );
}

function Disabled({ children }: { children: React.ReactNode }) {
  return (
    <button className="btn w-full border border-line bg-fill-2 py-3.5 text-[14px] font-medium text-ink-3" disabled style={{ opacity: 1 }}>
      {children}
    </button>
  );
}

function OpenChat({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="btn w-full bg-kakao py-3.5 text-ink">
      오픈채팅방 들어가기
    </a>
  );
}
