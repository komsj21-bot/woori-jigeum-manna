"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, isAdmin, type CurrentUser } from "@/lib/session";
import { notify } from "@/lib/notify";
import { parseKstLocal, formatDateTime } from "@/lib/time";
import { CATEGORIES, ONLINE_PLATFORMS, REGIONS, REPORT_REASONS } from "@/lib/constants";
import type { Prisma } from "@/generated/prisma/client";
import { AGE_MAX_LIMIT, AGE_MIN_LIMIT, ageOf, currentKstYear, formatAgeRange } from "@/lib/age";

export type FormState = { error?: string; ok?: string } | undefined;

class UserError extends Error {}

async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.isBanned) throw new UserError("이용이 제한된 계정이에요. 관리자에게 문의해 주세요.");
  return user;
}

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) throw new UserError("관리자만 할 수 있어요.");
  return user;
}

/** 액션 실행 후 에러를 사용자 메시지로 바꿔 돌려줍니다. redirect 등 Next 내부 에러는 그대로 던집니다. */
async function run(fn: () => Promise<string | void>): Promise<FormState> {
  try {
    const ok = await fn();
    return ok ? { ok } : { ok: "완료됐어요." };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optStr = (fd: FormData, k: string) => str(fd, k) || null;
const int = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : NaN;
};

/* ───────────────────────── 모임 만들기 / 수정 ───────────────────────── */

type DateInput = { start: string; end?: string; memo?: string };

function parseMeetingForm(fd: FormData) {
  const mode = str(fd, "mode");
  if (mode !== "OFFLINE" && mode !== "ONLINE") throw new UserError("온라인/오프라인을 선택해 주세요.");

  const category = str(fd, "category");
  if (!CATEGORIES.some((c) => c.value === category)) throw new UserError("모임 주제를 선택해 주세요.");

  const title = str(fd, "title");
  if (title.length < 2 || title.length > 60) throw new UserError("모임 이름은 2~60자로 적어 주세요.");
  const description = str(fd, "description");
  if (description.length < 10 || description.length > 3000) throw new UserError("모임 소개는 10~3000자로 적어 주세요.");

  const joinType = str(fd, "joinType") === "APPROVAL" ? "APPROVAL" : "FIRST_COME";

  const minMembers = int(fd, "minMembers");
  const maxMembers = int(fd, "maxMembers");
  if (minMembers === null || Number.isNaN(minMembers) || minMembers < 2) throw new UserError("최소 인원은 2명 이상이어야 해요. (모임장 포함)");
  if (maxMembers === null || Number.isNaN(maxMembers) || maxMembers < minMembers) throw new UserError("최대 인원은 최소 인원보다 같거나 많아야 해요.");
  if (maxMembers > 300) throw new UserError("최대 인원은 300명까지 가능해요.");

  let maleMax: number | null = null;
  let femaleMax: number | null = null;
  if (fd.get("useGender") === "on") {
    maleMax = int(fd, "maleMax");
    femaleMax = int(fd, "femaleMax");
    if (maleMax === null || femaleMax === null || Number.isNaN(maleMax) || Number.isNaN(femaleMax) || maleMax < 0 || femaleMax < 0) {
      throw new UserError("성비를 쓰려면 남성/여성 최대 인원을 모두 적어 주세요.");
    }
    if (maleMax + femaleMax < maxMembers) throw new UserError(`남녀 최대 인원의 합이 최대 인원(${maxMembers}명)보다 적어요.`);
  }

  let ageMin: number | null = null;
  let ageMax: number | null = null;
  if (fd.get("useAge") === "on") {
    ageMin = int(fd, "ageMin");
    ageMax = int(fd, "ageMax");
    if (Number.isNaN(ageMin) || Number.isNaN(ageMax)) throw new UserError("나이는 숫자로 적어 주세요.");
    if (ageMin === null && ageMax === null) throw new UserError("나이 제한을 쓰려면 최소 또는 최대 나이를 적어 주세요.");
    for (const a of [ageMin, ageMax]) {
      if (a !== null && (a < AGE_MIN_LIMIT || a > AGE_MAX_LIMIT)) throw new UserError(`나이는 ${AGE_MIN_LIMIT}~${AGE_MAX_LIMIT}세 사이로 적어 주세요.`);
    }
    if (ageMin !== null && ageMax !== null && ageMin > ageMax) throw new UserError("최소 나이가 최대 나이보다 많아요.");
  }

  let region: string | null = null;
  let placeName: string | null = null;
  let placeAddress: string | null = null;
  let onlinePlatform: string | null = null;
  let onlineUrl: string | null = null;
  if (mode === "OFFLINE") {
    region = str(fd, "region");
    if (!REGIONS.includes(region as (typeof REGIONS)[number])) throw new UserError("지역을 선택해 주세요.");
    placeName = str(fd, "placeName");
    if (!placeName) throw new UserError("모임 장소를 적어 주세요.");
    placeAddress = optStr(fd, "placeAddress");
  } else {
    onlinePlatform = str(fd, "onlinePlatform");
    if (!ONLINE_PLATFORMS.includes(onlinePlatform as (typeof ONLINE_PLATFORMS)[number])) throw new UserError("온라인 플랫폼을 선택해 주세요.");
    onlineUrl = optStr(fd, "onlineUrl");
    if (onlineUrl && !/^https?:\/\//.test(onlineUrl)) throw new UserError("온라인 접속 링크는 http(s)://로 시작해야 해요.");
  }

  const openChatUrl = optStr(fd, "openChatUrl");
  if (openChatUrl && !/^https:\/\/open\.kakao\.com\//.test(openChatUrl)) {
    throw new UserError("카톡 오픈채팅 링크는 https://open.kakao.com/ 으로 시작해야 해요.");
  }
  const fee = optStr(fd, "fee");

  let rawDates: DateInput[] = [];
  try {
    rawDates = JSON.parse(str(fd, "dates") || "[]");
  } catch {
    throw new UserError("날짜 형식이 올바르지 않아요.");
  }
  const dates = rawDates
    .filter((d) => d.start)
    .map((d, i) => {
      const startsAt = parseKstLocal(d.start);
      if (!startsAt) throw new UserError(`${i + 1}번째 날짜를 확인해 주세요.`);
      const endsAt = d.end ? parseKstLocal(d.end) : null;
      if (d.end && (!endsAt || endsAt <= startsAt)) throw new UserError(`${i + 1}번째 날짜의 종료 시간은 시작 시간 이후여야 해요.`);
      return { startsAt, endsAt, memo: d.memo?.trim() || null };
    })
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  if (dates.length === 0) throw new UserError("모임 날짜를 하나 이상 넣어 주세요.");
  if (dates.length > 30) throw new UserError("날짜는 30개까지 넣을 수 있어요.");

  const recruitStart = parseKstLocal(str(fd, "recruitStart"));
  const recruitEnd = parseKstLocal(str(fd, "recruitEnd"));
  if (!recruitStart || !recruitEnd) throw new UserError("모집 기간을 입력해 주세요.");
  if (recruitEnd <= recruitStart) throw new UserError("모집 마감은 모집 시작 이후여야 해요.");
  if (recruitEnd > dates[0].startsAt) throw new UserError("모집 마감은 첫 모임 날짜보다 앞서야 해요.");

  return {
    mode,
    category,
    title,
    description,
    joinType,
    minMembers,
    maxMembers,
    maleMax,
    femaleMax,
    ageMin,
    ageMax,
    region,
    placeName,
    placeAddress,
    onlinePlatform,
    onlineUrl,
    openChatUrl,
    fee,
    recruitStart,
    recruitEnd,
    dates,
  } as const;
}

export async function saveMeeting(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  let meetingId = str(fd, "meetingId");
  const result = await run(async () => {
    if (user.isBanned) throw new UserError("이용이 제한된 계정이에요.");
    const { dates, ...data } = parseMeetingForm(fd);
    const usesGender = data.maleMax !== null;
    if (usesGender && !user.gender) throw new UserError("성비 조건을 쓰려면 먼저 내 정보에서 성별을 설정해 주세요.");

    if (!meetingId) {
      if (data.recruitEnd < new Date()) throw new UserError("모집 마감이 이미 지났어요.");
      if (dates[0].startsAt < new Date()) throw new UserError("모임 날짜는 지금 이후여야 해요.");
      const created = await db.meeting.create({
        data: {
          ...data,
          hostId: user.id,
          dates: { create: dates },
          participations: { create: { userId: user.id, status: "APPROVED" } },
        },
      });
      meetingId = created.id;
      return;
    }

    const meeting = await db.meeting.findUnique({
      where: { id: meetingId },
      include: { participations: { where: { status: "APPROVED" }, include: { user: { select: { gender: true } } } } },
    });
    if (!meeting || meeting.hostId !== user.id) throw new UserError("모임장만 수정할 수 있어요.");
    if (meeting.status === "CANCELED") throw new UserError("취소된 모임은 수정할 수 없어요.");
    const approved = meeting.participations;
    if (data.maxMembers < approved.length) throw new UserError(`이미 ${approved.length}명이 참가 중이라 최대 인원을 그보다 줄일 수 없어요.`);
    if (usesGender) {
      const males = approved.filter((p) => p.user.gender === "MALE").length;
      const females = approved.filter((p) => p.user.gender === "FEMALE").length;
      if (data.maleMax! < males || data.femaleMax! < females) throw new UserError(`현재 참가자(남 ${males}명, 여 ${females}명)보다 성별 최대 인원을 줄일 수 없어요.`);
    }
    await db.$transaction([
      db.meetingDate.deleteMany({ where: { meetingId } }),
      db.meeting.update({ where: { id: meetingId }, data: { ...data, dates: { create: dates } } }),
    ]);
    await notify(
      meetingId,
      approved
        .filter((p) => p.userId !== user.id)
        .map((p) => ({ userId: p.userId, message: `'${data.title}' 모임 정보가 변경됐어요. 날짜와 장소를 다시 확인해 주세요.` })),
    );
  });
  if (result?.error) return result;
  revalidatePath("/");
  redirect(`/meetings/${meetingId}`);
}

/* ───────────────────────── 참가 / 취소 / 승인 ───────────────────────── */

type Tx = Prisma.TransactionClient;

async function lockMeeting(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT id FROM "Meeting" WHERE id = ${id} FOR UPDATE`;
  const m = await tx.meeting.findUnique({
    where: { id },
    include: {
      participations: { where: { status: "APPROVED" }, include: { user: { select: { gender: true } } } },
    },
  });
  if (!m || m.isHidden) throw new UserError("모임을 찾을 수 없어요.");
  return m;
}

function checkAge(m: { ageMin: number | null; ageMax: number | null }, birthYear: number | null, self: boolean) {
  if (m.ageMin === null && m.ageMax === null) return;
  const range = formatAgeRange(m.ageMin, m.ageMax);
  if (!birthYear) {
    throw new UserError(self ? `${range} 모임이에요. 내 정보에서 출생연도를 먼저 설정해 주세요.` : "신청자가 출생연도를 설정하지 않아 나이를 확인할 수 없어요.");
  }
  const age = ageOf(birthYear);
  if ((m.ageMin !== null && age < m.ageMin) || (m.ageMax !== null && age > m.ageMax)) {
    throw new UserError(self ? `${range}만 참가할 수 있는 모임이에요.` : `신청자 나이(${age}세)가 모임 조건(${range})에 맞지 않아요.`);
  }
}

function checkCapacity(
  m: Awaited<ReturnType<typeof lockMeeting>>,
  gender: "MALE" | "FEMALE" | null,
) {
  if (m.participations.length >= m.maxMembers) throw new UserError("정원이 다 찼어요.");
  if (m.maleMax !== null && m.femaleMax !== null) {
    if (!gender) throw new UserError("성비가 정해진 모임이에요. 내 정보에서 성별을 먼저 설정해 주세요.");
    const same = m.participations.filter((p) => p.user.gender === gender).length;
    const limit = gender === "MALE" ? m.maleMax : m.femaleMax;
    if (same >= limit) throw new UserError(`${gender === "MALE" ? "남성" : "여성"} 자리가 다 찼어요.`);
  }
}

export async function joinMeeting(meetingId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const res = await run(async () => {
    const user = await requireUser();
    const message = str(fd, "message").slice(0, 300) || null;
    const out = await db.$transaction(async (tx) => {
      const m = await lockMeeting(tx, meetingId);
      const now = new Date();
      if (m.status === "CANCELED") throw new UserError("취소된 모임이에요.");
      if (now < m.recruitStart) throw new UserError("아직 모집 기간이 아니에요.");
      if (now > m.recruitEnd) throw new UserError("모집 기간이 끝났어요.");
      if (m.hostId === user.id) throw new UserError("내가 만든 모임이에요.");
      const existing = await tx.participation.findUnique({ where: { meetingId_userId: { meetingId, userId: user.id } } });
      if (existing?.status === "APPROVED") throw new UserError("이미 참가 중이에요.");
      if (existing?.status === "PENDING") throw new UserError("이미 신청했어요. 모임장의 승인을 기다려 주세요.");
      if (existing?.status === "REJECTED") throw new UserError("이 모임에는 다시 신청할 수 없어요.");
      checkAge(m, user.birthYear, true);
      checkCapacity(m, user.gender);
      const status = m.joinType === "FIRST_COME" ? "APPROVED" : "PENDING";
      await tx.participation.upsert({
        where: { meetingId_userId: { meetingId, userId: user.id } },
        create: { meetingId, userId: user.id, status, message },
        update: { status, message },
      });
      return { m, status, count: m.participations.length + (status === "APPROVED" ? 1 : 0) };
    });

    const { m, status, count } = out;
    if (status === "APPROVED") {
      const targets = [
        { userId: m.hostId, message: `'${m.title}'에 ${user.nickname}님이 참가했어요. (현재 ${count}/${m.maxMembers}명)` },
        { userId: user.id, message: `'${m.title}' 참가가 확정됐어요.${m.openChatUrl ? " 모임 페이지에서 오픈채팅방에 입장해 주세요." : ""}` },
      ];
      if (m.status === "RECRUITING" && count === m.minMembers) {
        targets.push({ userId: m.hostId, message: `'${m.title}' 최소 인원 ${m.minMembers}명이 모였어요! 모임을 확정해 주세요.` });
      }
      if (count === m.maxMembers) {
        targets.push({ userId: m.hostId, message: `'${m.title}' 정원 ${m.maxMembers}명이 모두 찼어요.` });
      }
      await notify(m.id, targets);
      revalidatePath(`/meetings/${meetingId}`);
      return "참가 완료! 모임장에게 알림을 보냈어요.";
    }
    await notify(m.id, [
      { userId: m.hostId, message: `'${m.title}'에 ${user.nickname}님이 참가를 신청했어요. 승인해 주세요.` },
    ]);
    revalidatePath(`/meetings/${meetingId}`);
    return "참가 신청 완료! 모임장이 승인하면 알려드릴게요.";
  });
  return res;
}

export async function leaveMeeting(meetingId: string): Promise<FormState> {
  return run(async () => {
    const user = await requireUser();
    const m = await db.meeting.findUnique({ where: { id: meetingId } });
    if (!m) throw new UserError("모임을 찾을 수 없어요.");
    if (m.hostId === user.id) throw new UserError("모임장은 참가 취소 대신 모임 취소를 해 주세요.");
    const p = await db.participation.findUnique({ where: { meetingId_userId: { meetingId, userId: user.id } } });
    if (!p || (p.status !== "APPROVED" && p.status !== "PENDING")) throw new UserError("참가 중인 모임이 아니에요.");
    await db.participation.update({ where: { id: p.id }, data: { status: "LEFT" } });
    const count = await db.participation.count({ where: { meetingId, status: "APPROVED" } });
    await notify(meetingId, [
      {
        userId: m.hostId,
        message:
          p.status === "APPROVED"
            ? `'${m.title}'에서 ${user.nickname}님이 참가를 취소했어요. (현재 ${count}/${m.maxMembers}명)`
            : `'${m.title}'에서 ${user.nickname}님이 참가 신청을 취소했어요.`,
      },
    ]);
    revalidatePath(`/meetings/${meetingId}`);
    return "참가를 취소했어요.";
  });
}

export async function decideParticipant(participationId: string, approve: boolean): Promise<FormState> {
  return run(async () => {
    const user = await requireUser();
    const p = await db.participation.findUnique({ where: { id: participationId }, include: { meeting: true, user: true } });
    if (!p || p.meeting.hostId !== user.id) throw new UserError("모임장만 할 수 있어요.");
    if (p.status !== "PENDING") throw new UserError("이미 처리된 신청이에요.");
    const meetingId = p.meetingId;

    if (!approve) {
      await db.participation.update({ where: { id: p.id }, data: { status: "REJECTED" } });
      await notify(meetingId, [{ userId: p.userId, message: `아쉽지만 '${p.meeting.title}' 참가 신청이 거절됐어요.` }]);
      revalidatePath(`/meetings/${meetingId}`);
      return "거절했어요.";
    }

    const count = await db.$transaction(async (tx) => {
      const m = await lockMeeting(tx, meetingId);
      if (m.status === "CANCELED") throw new UserError("취소된 모임이에요.");
      checkAge(m, p.user.birthYear, false);
      checkCapacity(m, p.user.gender);
      await tx.participation.update({ where: { id: p.id }, data: { status: "APPROVED" } });
      return m.participations.length + 1;
    });
    const m = p.meeting;
    const targets = [
      { userId: p.userId, message: `'${m.title}' 참가가 승인됐어요!${m.openChatUrl ? " 모임 페이지에서 오픈채팅방에 입장해 주세요." : ""}` },
      { userId: m.hostId, message: `${p.user.nickname}님 참가를 승인했어요. (현재 ${count}/${m.maxMembers}명)` },
    ];
    if (m.status === "RECRUITING" && count === m.minMembers) {
      targets.push({ userId: m.hostId, message: `'${m.title}' 최소 인원 ${m.minMembers}명이 모였어요! 모임을 확정해 주세요.` });
    }
    await notify(meetingId, targets);
    revalidatePath(`/meetings/${meetingId}`);
    return "승인했어요.";
  });
}

/* ───────────────────────── 확정 / 취소 ───────────────────────── */

export async function confirmMeeting(meetingId: string): Promise<FormState> {
  return run(async () => {
    const user = await requireUser();
    const m = await db.meeting.findUnique({
      where: { id: meetingId },
      include: {
        participations: { where: { status: "APPROVED" }, select: { userId: true } },
        dates: { orderBy: { startsAt: "asc" }, take: 1 },
      },
    });
    if (!m || m.hostId !== user.id) throw new UserError("모임장만 확정할 수 있어요.");
    if (m.status !== "RECRUITING") throw new UserError("모집 중인 모임만 확정할 수 있어요.");
    if (m.participations.length < m.minMembers) throw new UserError(`최소 인원 ${m.minMembers}명이 모여야 확정할 수 있어요. (현재 ${m.participations.length}명)`);
    await db.meeting.update({ where: { id: meetingId }, data: { status: "CONFIRMED", confirmedAt: new Date() } });
    const when = m.dates[0] ? ` 첫 모임: ${formatDateTime(m.dates[0].startsAt)}` : "";
    await notify(
      meetingId,
      m.participations
        .filter((p) => p.userId !== user.id)
        .map((p) => ({ userId: p.userId, message: `'${m.title}' 모임이 확정됐어요! 🎉${when}` })),
    );
    revalidatePath(`/meetings/${meetingId}`);
    revalidatePath("/");
    return "모임을 확정하고 참가자들에게 알림을 보냈어요.";
  });
}

async function cancelInternal(meetingId: string, reason: string, byAdmin: boolean, actorId: string) {
  const m = await db.meeting.findUnique({
    where: { id: meetingId },
    include: { participations: { where: { status: { in: ["APPROVED", "PENDING"] } }, select: { userId: true } } },
  });
  if (!m) throw new UserError("모임을 찾을 수 없어요.");
  if (!byAdmin && m.hostId !== actorId) throw new UserError("모임장만 취소할 수 있어요.");
  if (m.status === "CANCELED") throw new UserError("이미 취소된 모임이에요.");
  await db.meeting.update({
    where: { id: meetingId },
    data: { status: "CANCELED", canceledAt: new Date(), cancelReason: reason },
  });
  await notify(
    meetingId,
    m.participations
      .filter((p) => p.userId !== actorId)
      .map((p) => ({ userId: p.userId, message: `'${m.title}' 모임이 취소됐어요. 사유: ${reason}` })),
  );
  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/");
}

export async function cancelMeeting(meetingId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  return run(async () => {
    const user = await requireUser();
    const reason = str(fd, "reason").slice(0, 200);
    if (!reason) throw new UserError("취소 사유를 적어 주세요.");
    await cancelInternal(meetingId, reason, false, user.id);
    return "모임을 취소하고 참가자들에게 알림을 보냈어요.";
  });
}

/* ───────────────────────── 신고 ───────────────────────── */

export async function submitReport(_prev: FormState, fd: FormData): Promise<FormState> {
  return run(async () => {
    const user = await requireUser();
    const targetType = str(fd, "targetType") === "USER" ? "USER" : "MEETING";
    const meetingId = optStr(fd, "meetingId");
    const reportedUserId = optStr(fd, "reportedUserId");
    const reason = str(fd, "reason");
    const detail = str(fd, "detail").slice(0, 1000) || null;
    if (!REPORT_REASONS.includes(reason as (typeof REPORT_REASONS)[number])) throw new UserError("신고 사유를 선택해 주세요.");
    if (targetType === "USER") {
      if (!reportedUserId) throw new UserError("신고할 회원을 찾을 수 없어요.");
      if (reportedUserId === user.id) throw new UserError("본인은 신고할 수 없어요.");
    } else if (!meetingId) {
      throw new UserError("신고할 모임을 찾을 수 없어요.");
    }
    const dup = await db.report.findFirst({
      where: {
        reporterId: user.id,
        status: "OPEN",
        targetType,
        ...(targetType === "USER" ? { reportedUserId } : { meetingId }),
      },
    });
    if (dup) throw new UserError("이미 신고가 접수돼 검토 중이에요.");
    await db.report.create({
      data: {
        reporterId: user.id,
        targetType,
        meetingId,
        reportedUserId: targetType === "USER" ? reportedUserId : null,
        reason,
        detail,
      },
    });
    return "신고가 접수됐어요. 관리자가 확인할게요.";
  });
}

/* ───────────────────────── 내 정보 / 알림 ───────────────────────── */

export async function updateProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const res = await run(async () => {
    const nickname = str(fd, "nickname");
    if (nickname.length < 1 || nickname.length > 20) throw new UserError("닉네임은 1~20자로 적어 주세요.");
    const g = str(fd, "gender");
    const gender = g === "MALE" || g === "FEMALE" ? g : null;
    const bio = str(fd, "bio").slice(0, 200) || null;
    const by = int(fd, "birthYear");
    const thisYear = currentKstYear();
    if (by !== null && (Number.isNaN(by) || by < thisYear - AGE_MAX_LIMIT || by > thisYear - AGE_MIN_LIMIT)) {
      throw new UserError("출생연도를 확인해 주세요.");
    }
    await db.user.update({
      where: { id: user.id },
      data: { nickname, gender, bio, birthYear: by, notifyByKakao: fd.get("notifyByKakao") === "on" },
    });
    return "저장했어요.";
  });
  const next = str(fd, "next");
  if (res?.ok && next.startsWith("/") && !next.startsWith("//")) redirect(next);
  revalidatePath("/me");
  return res;
}

export async function markAllRead() {
  const user = await getCurrentUser();
  if (!user) return;
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/notifications");
}

/* ───────────────────────── 관리자 ───────────────────────── */

export async function adminUpdateReport(reportId: string, status: "RESOLVED" | "DISMISSED" | "OPEN", fd: FormData) {
  await requireAdmin();
  await db.report.update({
    where: { id: reportId },
    data: {
      status,
      adminMemo: str(fd, "adminMemo").slice(0, 500) || null,
      resolvedAt: status === "OPEN" ? null : new Date(),
    },
  });
  revalidatePath("/admin");
}

export async function adminSetMeetingHidden(meetingId: string, hidden: boolean) {
  await requireAdmin();
  await db.meeting.update({ where: { id: meetingId }, data: { isHidden: hidden } });
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function adminCancelMeeting(meetingId: string) {
  const admin = await requireAdmin();
  try {
    await cancelInternal(meetingId, "운영 정책 위반으로 관리자가 취소했어요.", true, admin.id);
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
  }
  revalidatePath("/admin");
}

export async function adminSetUserBanned(userId: string, banned: boolean) {
  await requireAdmin();
  await db.user.update({ where: { id: userId }, data: { isBanned: banned } });
  revalidatePath("/admin");
}
