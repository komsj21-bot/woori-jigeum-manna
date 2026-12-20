import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import {
  adminCancelMeeting,
  adminSetMeetingHidden,
  adminSetUserBanned,
  adminUpdateReport,
} from "@/app/actions";

const STATUS_LABEL = { OPEN: "접수", RESOLVED: "조치 완료", DISMISSED: "문제 없음" } as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await getCurrentUser();
  if (!isAdmin(user)) notFound();
  const { status = "OPEN" } = await searchParams;

  const [reports, counts, stats] = await Promise.all([
    db.report.findMany({
      where: status === "DONE" ? { status: { in: ["RESOLVED", "DISMISSED"] } } : { status: "OPEN" },
      orderBy: { createdAt: status === "DONE" ? "desc" : "asc" },
      take: 100,
      include: {
        reporter: { select: { nickname: true } },
        meeting: { select: { id: true, title: true, isHidden: true, status: true, host: { select: { id: true, nickname: true, isBanned: true } } } },
        reportedUser: { select: { id: true, nickname: true, isBanned: true, kakaoId: true } },
      },
    }),
    db.report.groupBy({ by: ["status"], _count: true }),
    Promise.all([db.user.count(), db.meeting.count(), db.meeting.count({ where: { status: "RECRUITING" } })]),
  ]);
  const openCount = counts.find((c) => c.status === "OPEN")?._count ?? 0;

  // 같은 대상에 대한 누적 신고 수
  const targetCounts = await db.report.groupBy({
    by: ["meetingId", "reportedUserId", "targetType"],
    _count: true,
  });
  const countFor = (r: (typeof reports)[number]) =>
    targetCounts.find((t) =>
      r.targetType === "USER"
        ? t.targetType === "USER" && t.reportedUserId === r.reportedUserId
        : t.targetType === "MEETING" && t.meetingId === r.meetingId,
    )?._count ?? 1;

  return (
    <div className="space-y-5 pt-7">
      <h1 className="text-[22px] font-semibold tracking-[-0.03em]">관리자</h1>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["회원", stats[0]],
          ["전체 모임", stats[1]],
          ["모집 중", stats[2]],
        ].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-line p-4">
            <p className="text-[13px] text-ink-3">{l}</p>
            <p className="mt-1 text-[20px] font-semibold tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-5 border-b border-line">
        <Link href="/admin" className={`-mb-px border-b-2 pb-2.5 text-[15px] font-semibold ${status !== "DONE" ? "border-ink text-ink" : "border-transparent text-ink-4"}`}>
          처리 대기 {openCount}
        </Link>
        <Link href="/admin?status=DONE" className={`-mb-px border-b-2 pb-2.5 text-[15px] font-semibold ${status === "DONE" ? "border-ink text-ink" : "border-transparent text-ink-4"}`}>
          처리 완료
        </Link>
      </div>

      <ul className="space-y-3">
        {reports.map((r) => {
          const target = r.targetType === "USER" ? r.reportedUser : r.meeting?.host;
          return (
            <li key={r.id} className="space-y-2.5 rounded-xl border border-line p-4 text-[14px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`chip ${r.targetType === "USER" ? "border-brand-200 text-brand-600" : "text-ink-2"}`}>
                  {r.targetType === "USER" ? "회원 신고" : "모임 신고"}
                </span>
                <span className="chip border-red-200 text-red-600">{r.reason}</span>
                <span className="chip text-ink-2">누적 {countFor(r)}건</span>
                <span className="chip text-ink-3">{STATUS_LABEL[r.status]}</span>
              </div>
              {r.targetType === "USER" ? (
                <p>
                  대상 회원: <b>{r.reportedUser?.nickname ?? "(알 수 없음)"}</b>
                  {r.reportedUser?.isBanned && <span className="ml-1 text-red-600">(이용 제한 중)</span>}
                </p>
              ) : null}
              {r.meeting && (
                <p>
                  {r.targetType === "USER" ? "관련 모임" : "대상 모임"}:{" "}
                  <Link href={`/meetings/${r.meeting.id}`} className="font-semibold text-brand-500">
                    {r.meeting.title}
                  </Link>
                  {r.meeting.isHidden && <span className="ml-1 text-red-600">(숨김)</span>}
                  {r.meeting.status === "CANCELED" && <span className="ml-1 text-ink-3">(취소됨)</span>}
                  {r.targetType === "MEETING" && <span className="text-ink-3"> · 모임장 {r.meeting.host.nickname}</span>}
                </p>
              )}
              {r.detail && <p className="whitespace-pre-wrap rounded-lg bg-white p-2 text-ink-2">{r.detail}</p>}
              <p className="text-xs text-ink-4">
                신고자 {r.reporter.nickname} · {formatDateTime(r.createdAt)}
                {r.resolvedAt && ` · 처리 ${formatDateTime(r.resolvedAt)}`}
              </p>
              {r.adminMemo && <p className="text-xs text-ink-2">관리자 메모: {r.adminMemo}</p>}

              <div className="flex flex-wrap gap-1.5 border-t border-line pt-2">
                {r.meeting && (
                  <>
                    <form action={adminSetMeetingHidden.bind(null, r.meeting.id, !r.meeting.isHidden)}>
                      <button className="rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-medium">
                        {r.meeting.isHidden ? "모임 숨김 해제" : "모임 숨기기"}
                      </button>
                    </form>
                    {r.meeting.status !== "CANCELED" && (
                      <form action={adminCancelMeeting.bind(null, r.meeting.id)}>
                        <button className="rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-medium text-red-600 bg-white">모임 강제 취소</button>
                      </form>
                    )}
                  </>
                )}
                {target && (
                  <form action={adminSetUserBanned.bind(null, target.id, !target.isBanned)}>
                    <button className={`rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-medium ${target.isBanned ? "text-ink-2" : "text-red-500"}`}>
                      {target.isBanned ? `${target.nickname} 제한 해제` : `${target.nickname} 이용 제한`}
                    </button>
                  </form>
                )}
              </div>

              {r.status === "OPEN" ? (
                <form className="flex gap-1.5">
                  <input name="adminMemo" className="input py-2 text-[13px]" placeholder="처리 메모 (선택)" />
                  <button formAction={adminUpdateReport.bind(null, r.id, "DISMISSED")} className="shrink-0 rounded-lg border border-line px-2.5 text-[12px] font-medium">
                    문제 없음
                  </button>
                  <button formAction={adminUpdateReport.bind(null, r.id, "RESOLVED")} className="shrink-0 rounded-lg bg-ink px-2.5 text-[12px] font-medium text-white">
                    조치 완료
                  </button>
                </form>
              ) : (
                <form>
                  <button formAction={adminUpdateReport.bind(null, r.id, "OPEN")} className="text-xs text-ink-4 underline">
                    다시 열기
                  </button>
                </form>
              )}
            </li>
          );
        })}
        {reports.length === 0 && <li className="py-16 text-center text-[15px] text-ink-3">처리할 신고가 없어요</li>}
      </ul>
    </div>
  );
}
