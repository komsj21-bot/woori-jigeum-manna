import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { db } from "@/lib/db";
import { Avatar } from "@/components/Avatar";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "우리 지금 만나",
  description: "독서, 등산, 스터디, 와인, 전시회, 운동… 오프라인·온라인 모임을 찾고 만들어요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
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
      <body className="min-h-full bg-white">
        <div className="mx-auto flex min-h-screen max-w-md flex-col bg-white">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-white/95 px-5 backdrop-blur">
            <Link href="/" className="text-[19px] font-bold tracking-tight text-ink">
              우리 지금 만나
            </Link>
            <nav className="flex items-center gap-1 text-[15px] font-medium text-ink-2">
              {user ? (
                <>
                  {isAdmin(user) && (
                    <Link href="/admin" className="rounded-xl px-2.5 py-1.5 text-[14px] text-ink-3 hover:bg-fill">
                      관리
                    </Link>
                  )}
                  <Link href="/notifications" className="relative rounded-xl p-2 hover:bg-fill" aria-label="알림">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="#b0b8c1" aria-hidden>
                      <path d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5v3.6c0 .7-.2 1.4-.6 2l-1.1 1.7A1.2 1.2 0 0 0 4.8 18h14.4a1.2 1.2 0 0 0 1-1.7l-1.1-1.7c-.4-.6-.6-1.3-.6-2V9A6.5 6.5 0 0 0 12 2.5Z" />
                      <path d="M9.2 19.5a2.9 2.9 0 0 0 5.6 0H9.2Z" />
                    </svg>
                    {unread > 0 && (
                      <span className="absolute right-1 top-1 min-w-[16px] rounded-full bg-red-500 px-1 text-center text-[10px] font-bold leading-[16px] text-white ring-2 ring-white">
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                  </Link>
                  <Link href="/me" className="rounded-full p-1 hover:bg-fill" aria-label="내 정보">
                    <Avatar src={user.profileImage} name={user.nickname} size={28} />
                  </Link>
                </>
              ) : (
                <Link href="/login" className="rounded-xl bg-fill px-3.5 py-2 text-[14px] font-semibold text-ink-2">
                  로그인
                </Link>
              )}
            </nav>
          </header>
          <main className="flex-1 px-5 pb-32 pt-2">
            {loadError ? (
              <div className="rounded-3xl bg-red-50 p-5 text-sm text-red-600">
                <p className="font-bold">서버에서 데이터를 불러오지 못했어요.</p>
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
