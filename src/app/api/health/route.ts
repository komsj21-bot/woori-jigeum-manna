import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, getSessionUserId, isAdmin } from "@/lib/session";

/** 배포 환경 점검용: 환경변수 유무와 DB 연결/테이블 상태를 보여 줍니다. 비밀값은 표시하지 않습니다. */
export async function GET() {
  const result: Record<string, unknown> = {};
  const url = process.env.DATABASE_URL ?? "";
  try {
    const u = new URL(url);
    result.db_host = `${u.hostname}:${u.port || "5432"}`;
    result.db_password_placeholder_left = url.includes("[YOUR-PASSWORD]");
  } catch {
    result.db_host = url ? "형식 오류" : "없음";
  }
  result.env = {
    DATABASE_URL: Boolean(url),
    SESSION_SECRET: (process.env.SESSION_SECRET ?? "").length >= 32 ? "ok" : "없음 또는 32자 미만",
    KAKAO_REST_API_KEY: Boolean(process.env.KAKAO_REST_API_KEY),
    KAKAO_CLIENT_SECRET: Boolean(process.env.KAKAO_CLIENT_SECRET),
    APP_URL: process.env.APP_URL ?? "없음",
  };

  const step = async (name: string, fn: () => Promise<unknown>) => {
    try {
      result[name] = await fn();
    } catch (e) {
      result[name] = `오류: ${e instanceof Error ? e.message : String(e)}`.replace(/postgres(ql)?:\/\/\S+/g, "postgres://***");
    }
  };
  await step("db_ping", async () => (await db.$queryRaw`SELECT 1 as ok`) && "ok");
  await step("tables", async () => ({
    users: await db.user.count(),
    meetings: await db.meeting.count(),
    notifications: await db.notification.count(),
    reports: await db.report.count(),
  }));
  await step("session", async () => {
    const id = await getSessionUserId();
    if (!id) return "로그인 안 됨";
    const u = await db.user.findUnique({ where: { id }, select: { nickname: true, kakaoId: true } });
    return u ? `로그인됨 (${u.nickname})` : "세션은 있는데 회원 없음";
  });
  await step("home_query", async () => {
    const rows = await db.meeting.findMany({
      take: 5,
      include: {
        dates: { orderBy: { startsAt: "asc" }, select: { startsAt: true } },
        _count: { select: { participations: { where: { status: "APPROVED" } } } },
      },
    });
    return `ok (${rows.length})`;
  });
  // 관리자가 아니면 정상 여부만 보여 줍니다. (관리자 지정 전에는 누구나 자세히 볼 수 있음)
  const adminSet = Boolean(process.env.ADMIN_KAKAO_IDS?.trim());
  if (adminSet && !isAdmin(await getCurrentUser().catch(() => null))) {
    const ok = result.db_ping === "ok" && typeof result.tables === "object" && typeof result.home_query === "string" && result.home_query.startsWith("ok");
    return NextResponse.json({ ok }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
