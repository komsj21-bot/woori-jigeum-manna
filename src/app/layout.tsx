import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { db } from "@/lib/db";
import { Avatar } from "@/components/Avatar";
import "./globals.css";

export const metadata: Metadata = {
  title: "우리 지금 만나",
  description: "독서, 등산, 스터디, 와인, 전시회, 운동… 오프라인·온라인 모임을 찾고 만들어요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ff6b3d",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let user: Awaited<ReturnType<typeof getCurrentUser>> = null;
  let unread = 0;
  let loadError: string | null = null;
  try {
    user = await getCurrentUser();
    unread = user ? await db.notification.count({ where: { userId: user.id, readAt: null } }) : 0;
  } catch (e) {
    // 배포 환경에서 원인을 바로 볼 수 있도록 오류 내용을 화면에 보여 줍니다 (DB 주소 등 비밀값은 가림).
    console.error("[layout] 데이터 로드 실패", e);
    loadError = (e instanceof Error ? `${e.name}: ${e.message}` : String(e)).replace(/postgres(ql)?:\/\/\S+/g, "postgres://***").slice(0, 800);
  }

  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full">
        <div className="mx-auto flex min-h-screen max-w-md flex-col bg-stone-50 shadow-sm">
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur">
            <Link href="/" className="text-lg font-extrabold tracking-tight text-brand-600">
              우리 지금 만나
            </Link>
            <nav className="flex items-center gap-3 text-sm font-medium text-stone-600">
              {user ? (
                <>
                  {isAdmin(user) && (
                    <Link href="/admin" className="rounded-lg px-2 py-1 text-red-600 hover:bg-red-50">
                      관리자
                    </Link>
                  )}
                  <Link href="/notifications" className="relative rounded-lg p-1 hover:bg-stone-100" aria-label="알림">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                    </svg>
                    {unread > 0 && (
                      <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-brand-500 px-1 text-center text-[11px] font-bold leading-[18px] text-white">
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                  </Link>
                  <Link href="/me" className="flex items-center gap-1.5 rounded-lg px-1 py-0.5 hover:bg-stone-100">
                    <Avatar src={user.profileImage} name={user.nickname} size={28} />
                  </Link>
                </>
              ) : (
                <Link href="/login" className="rounded-lg bg-kakao px-3 py-1.5 font-semibold text-stone-900">
                  카카오 로그인
                </Link>
              )}
            </nav>
          </header>
          <main className="flex-1 px-4 pb-28 pt-4">
            {loadError ? (
              <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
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

