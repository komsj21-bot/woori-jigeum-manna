"use client";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="ko">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24, textAlign: "center" }}>
        <h1 style={{ fontSize: 18 }}>화면을 불러오지 못했어요</h1>
        {error.digest && <p style={{ fontSize: 12, color: "#888" }}>오류 코드: {error.digest}</p>}
        <p>
          <a href="/api/health">상태 점검 페이지 열기</a> · {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/">홈으로</a>
        </p>
      </body>
    </html>
  );
}
