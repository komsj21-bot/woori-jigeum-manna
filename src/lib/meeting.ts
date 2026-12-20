import "server-only";
import { db } from "./db";
import { notify } from "./notify";
import type { MeetingStatus } from "@/generated/prisma/client";

export type Phase = {
  key: "upcoming" | "recruiting" | "full" | "closed" | "confirmed" | "canceled" | "done";
  label: string;
};

export function meetingPhase(
  m: { status: MeetingStatus; recruitStart: Date; recruitEnd: Date; maxMembers: number; lastDate?: Date | null },
  approvedCount: number,
  now = new Date(),
): Phase {
  if (m.status === "CANCELED") return { key: "canceled", label: "모임 취소" };
  if (m.lastDate && m.lastDate < now) return { key: "done", label: "종료" };
  if (m.status === "CONFIRMED") {
    if (approvedCount < m.maxMembers && now <= m.recruitEnd) return { key: "confirmed", label: "확정 · 추가 모집 중" };
    return { key: "confirmed", label: "모임 확정" };
  }
  if (now < m.recruitStart) return { key: "upcoming", label: "모집 예정" };
  if (now > m.recruitEnd) return { key: "closed", label: "모집 마감" };
  if (approvedCount >= m.maxMembers) return { key: "full", label: "정원 마감" };
  return { key: "recruiting", label: "모집 중" };
}

export function isJoinOpen(
  m: { status: MeetingStatus; recruitStart: Date; recruitEnd: Date },
  now = new Date(),
) {
  return m.status !== "CANCELED" && now >= m.recruitStart && now <= m.recruitEnd;
}

/**
 * 모집기간이 끝났는데 최소 인원을 못 채운 모임을 자동 취소하고 알림을 보냅니다.
 * 크론(/api/cron/sweep)과 홈 화면 방문 시 주기적으로 실행됩니다.
 */
let lastSweep = 0;
export async function sweepExpiredMeetings(force = false) {
  if (!force && Date.now() - lastSweep < 5 * 60 * 1000) return 0;
  lastSweep = Date.now();
  const expired = await db.meeting.findMany({
    where: { status: "RECRUITING", recruitEnd: { lt: new Date() } },
    select: {
      id: true,
      title: true,
      minMembers: true,
      hostId: true,
      participations: { where: { status: { in: ["APPROVED", "PENDING"] } }, select: { userId: true, status: true } },
    },
    take: 100,
  });
  let canceled = 0;
  for (const m of expired) {
    const approved = m.participations.filter((p) => p.status === "APPROVED").length;
    if (approved >= m.minMembers) continue;
    const updated = await db.meeting.updateMany({
      where: { id: m.id, status: "RECRUITING" },
      data: { status: "CANCELED", canceledAt: new Date(), cancelReason: `모집기간 내 최소 인원(${m.minMembers}명)이 모이지 않았어요.` },
    });
    if (updated.count === 0) continue;
    canceled++;
    await notify(
      m.id,
      m.participations.map((p) => ({
        userId: p.userId,
        message: `'${m.title}' 모임이 최소 인원(${m.minMembers}명) 미달로 취소됐어요.`,
      })),
    );
  }
  return canceled;
}
