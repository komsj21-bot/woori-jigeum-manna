"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-4xl">😥</p>
      <h1 className="mt-3 text-lg font-bold">화면을 불러오지 못했어요</h1>
      <p className="mt-1 text-sm text-stone-500">잠시 후 다시 시도해 주세요.</p>
      {error.digest && <p className="mt-3 font-mono text-xs text-stone-400">오류 코드: {error.digest}</p>}
      <div className="mt-5 flex gap-2">
        <button onClick={reset} className="btn-primary">다시 시도</button>
        <a href="/api/health" className="btn-outline">상태 점검</a>
      </div>
    </div>
  );
}
