import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

const ERRORS: Record<string, string> = {
  config: "카카오 로그인 설정(KAKAO_REST_API_KEY)이 아직 안 되어 있어요.",
  denied: "카카오 로그인을 취소했어요.",
  state: "로그인 요청이 만료됐어요. 다시 시도해 주세요.",
  kakao: "카카오 로그인 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; detail?: string; next?: string }> }) {
  const sp = await searchParams;
  if (await getCurrentUser()) redirect(sp.next ?? "/");
  const next = sp.next ?? "/";
  const devLogin = process.env.DEV_LOGIN === "1" && process.env.NODE_ENV !== "production";

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="text-5xl">👋</p>
      <h1 className="mt-4 text-2xl font-extrabold">우리 지금 만나</h1>
      <p className="mt-2 text-stone-500">카카오 계정으로 3초 만에 시작해요.</p>
      {sp.error && (
        <div className="mt-4 w-full rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">
          <p>{ERRORS[sp.error] ?? "로그인에 실패했어요."}</p>
          {sp.detail && <p className="mt-1 break-all text-left font-mono text-xs text-red-500">{sp.detail}</p>}
        </div>
      )}
      <a
        href={`/api/auth/kakao?next=${encodeURIComponent(next)}`}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-kakao py-3.5 text-[15px] font-semibold text-stone-900"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <path fill="#191919" d="M12 3C6.48 3 2 6.48 2 10.8c0 2.78 1.86 5.22 4.66 6.6l-.95 3.48c-.08.3.26.54.52.37l4.13-2.74c.54.06 1.08.09 1.64.09 5.52 0 10-3.48 10-7.8S17.52 3 12 3z" />
        </svg>
        카카오로 시작하기
      </a>
      <p className="mt-4 text-xs leading-relaxed text-stone-400">
        로그인 시 &lsquo;카카오톡 메시지 전송&rsquo;에 동의하시면
        <br />
        참가·확정·취소 소식을 카톡 &lsquo;나와의 채팅&rsquo;으로 받아볼 수 있어요.
      </p>
      {devLogin && (
        <div className="mt-10 w-full rounded-xl border border-dashed border-stone-300 p-3 text-left text-xs text-stone-500">
          <p className="mb-2 font-semibold">개발용 테스트 로그인</p>
          <div className="flex flex-wrap gap-2">
            {[
              ["민수", "MALE"],
              ["지영", "FEMALE"],
              ["현우", "MALE"],
              ["수진", "FEMALE"],
            ].map(([n, g]) => (
              <Link key={n} href={`/api/auth/dev?name=${n}&gender=${g}&next=${encodeURIComponent(next)}`} className="rounded-lg bg-stone-100 px-2 py-1">
                {n}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
