import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { db } from "@/lib/db";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/Icons";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "우리 지금 만나",
  description: "독서, 등산, 스터디, 와인, 전시회, 운동… 오프라인·온라인 모임을 찾고 만들어요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f5f2",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let user: Awaited<ReturnType<typeof getCurrentUser>> = null;
  let unread = 0;
  let loadError: string | null = null;
  try {
    user = await getCurrentUser();
    unread = user ? await db.notification.count({ where: { userId: user.id, readAt: null } }) : 0;
  } catch (e) {
    unstable_rethrow(e); // Next.js 내부 신호(동적 렌더링 등)는 그대로 전달
    // 배포 환경에서 원인을 바로 볼 수 있도록 오류 내용을 화면에 보여 줍니다 (DB 주소 등 비밀값은 가림).
    console.error("[layout] 데이터 로드 실패", e);
    loadError = (e instanceof Error ? `${e.name}: ${e.message}` : String(e)).replace(/postgres(ql)?:\/\/\S+/g, "postgres://***").slice(0, 800);
  }

  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-page">
        <div className="mx-auto flex min-h-screen max-w-md flex-col bg-page">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-page/85 px-5 backdrop-blur-md">
            <Link href="/" className="flex items-center gap-1.5 text-[16px] font-semibold tracking-tight text-ink">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-bold text-white" style={{ background: "linear-gradient(135deg,#1b1d24,#3d4fa8)" }} aria-hidden>
                만
              </span>
              우리 지금 만나
            </Link>
            <nav className="flex items-center gap-1 text-[15px] font-medium text-ink-2">
              {user ? (
                <>
                  {isAdmin(user) && (
                    <Link href="/admin" className="rounded-lg px-2.5 py-1.5 text-[13px] text-ink-3 hover:bg-fill">
                      관리
                    </Link>
                  )}
                  <Link href="/notifications" className="relative rounded-lg p-2 hover:bg-fill" aria-label="알림">
                    <Icon name="bell" size={22} className="text-ink-2" />
                    {unread > 0 && <span className="absolute right-2 top-2 h-[7px] w-[7px] rounded-full bg-brand-500 ring-2 ring-white" aria-label={`읽지 않은 알림 ${unread}개`} />}
                  </Link>
                  <Link href="/me" className="rounded-full p-1 hover:bg-fill" aria-label="내 정보">
                    <Avatar src={user.profileImage} name={user.nickname} size={28} />
                  </Link>
                </>
              ) : (
                <Link href="/login" className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-white">
                  로그인
                </Link>
              )}
            </nav>
          </header>
          <main className="flex-1 px-5 pb-32 pt-1">
            {loadError ? (
              <div className="mt-6 rounded-xl border border-red-200 p-4 text-sm text-red-600">
                <p className="font-semibold">서버에서 데이터를 불러오지 못했어요.</p>
                <p className="mt-2 whitespace-pre-wrap break-all font-mono text-xs">{loadError}</p>
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </body>
    </html>
  );
}
