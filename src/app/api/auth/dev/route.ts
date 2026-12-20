import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";

/** 로컬 개발용 테스트 로그인. DEV_LOGIN=1 이고 production이 아닐 때만 동작합니다. */
export async function GET(req: NextRequest) {
  if (process.env.DEV_LOGIN !== "1" || process.env.NODE_ENV === "production") {
    return new NextResponse("Not found", { status: 404 });
  }
  const name = req.nextUrl.searchParams.get("name") ?? "테스터";
  const gender = req.nextUrl.searchParams.get("gender");
  const kakaoId = `dev-${name}`;
  const user = await db.user.upsert({
    where: { kakaoId },
    create: {
      kakaoId,
      nickname: name,
      gender: gender === "MALE" || gender === "FEMALE" ? gender : null,
    },
    update: {},
  });
  await createSession(user.id);
  return NextResponse.redirect(new URL(req.nextUrl.searchParams.get("next") ?? "/", req.url));
}
