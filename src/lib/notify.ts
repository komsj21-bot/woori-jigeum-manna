import "server-only";
import { after } from "next/server";
import { db } from "./db";
import { sendKakaoMemo } from "./kakao";

type Target = { userId: string; message: string };

/**
 * 앱 내 알림을 저장하고, 카카오톡 '나에게 보내기'로도 전송합니다.
 * 카톡 전송은 응답 이후(after)에 처리해 화면이 느려지지 않게 합니다.
 */
export async function notify(meetingId: string | null, targets: Target[]) {
  if (targets.length === 0) return;
  await db.notification.createMany({
    data: targets.map((t) => ({ userId: t.userId, meetingId, message: t.message })),
  });
  const users = await db.user.findMany({
    where: { id: { in: targets.map((t) => t.userId) }, notifyByKakao: true, talkMessageAllowed: true },
    select: { id: true },
  });
  const allowed = new Set(users.map((u) => u.id));
  const path = meetingId ? `/meetings/${meetingId}` : "/notifications";
  after(async () => {
    await Promise.all(
      targets
        .filter((t) => allowed.has(t.userId))
        .map((t) => sendKakaoMemo(t.userId, `[우리 지금 만나]\n${t.message}`, path)),
    );
  });
}
