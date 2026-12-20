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
    <div className="flex min-h-[calc(100vh-10rem)] flex-col">
      <div className="flex-1 pt-10">
        <h1 className="text-[28px] font-bold leading-[1.35] tracking-tight">
          함께할 사람을
          <br />
          지금 만나 보세요
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-3">
          카카오 계정으로 바로 시작할 수 있어요.
          <br />
          참가·확정·취소 소식은 카톡으로 알려 드릴게요.
        </p>
        <div className="mt-12 flex justify-center text-[88px]">👋</div>
      </div>

      {sp.error && (
        <div className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-500">
          <p className="font-medium">{ERRORS[sp.error] ?? "로그인에 실패했어요."}</p>
          {sp.detail && <p className="mt-1 break-all font-mono text-[12px] text-red-400">{sp.detail}</p>}
        </div>
      )}
      <a href={`/api/auth/kakao?next=${encodeURIComponent(next)}`} className="btn w-full bg-kakao py-4 text-[17px] text-ink">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <path fill="#191919" d="M12 3C6.48 3 2 6.48 2 10.8c0 2.78 1.86 5.22 4.66 6.6l-.95 3.48c-.08.3.26.54.52.37l4.13-2.74c.54.06 1.08.09 1.64.09 5.52 0 10-3.48 10-7.8S17.52 3 12 3z" />
        </svg>
        카카오로 시작하기
      </a>
      <p className="mt-3 text-center text-[13px] text-ink-4">로그인할 때 &lsquo;카카오톡 메시지 전송&rsquo;에 동의하면 카톡 알림을 받아요</p>
      {devLogin && (
        <div className="mt-6 flex flex-wrap justify-center gap-2 text-[13px] text-ink-3">
          <span>개발용</span>
          {[
            ["민수", "MALE"],
            ["지영", "FEMALE"],
            ["현우", "MALE"],
            ["수진", "FEMALE"],
          ].map(([n, g]) => (
            <Link key={n} href={`/api/auth/dev?name=${n}&gender=${g}&next=${encodeURIComponent(next)}`} className="rounded-lg bg-fill px-2 py-1">
              {n}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
