import { NextRequest, NextResponse } from "next/server";
import { sweepExpiredMeetings } from "@/lib/meeting";

/** 모집 마감 후 최소 인원 미달 모임 자동 취소. Vercel Cron 등에서 호출합니다. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const canceled = await sweepExpiredMeetings(true);
  return NextResponse.json({ canceled });
}
