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
      <div className="flex-1 pt-14">
        <p className="text-[12px] font-medium tracking-[0.08em] text-brand-500">WOORI JIGEUM MANNA</p>
        <h1 className="mt-3 text-[26px] font-semibold leading-[1.35] tracking-[-0.03em]">
          함께할 사람을
          <br />
          지금 만나 보세요
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-ink-3">
          카카오 계정으로 바로 시작할 수 있어요.
          <br />
          참가·확정·취소 소식은 카톡으로 알려 드릴게요.
        </p>
        <ul className="mt-12 space-y-3 border-t border-line pt-6 text-[14px] text-ink-2">
          {["독서, 등산, 와인, 전시회까지 취향별 모임", "오프라인과 온라인 모임 모두", "참가·확정·취소 소식은 카카오톡으로"].map((t) => (
            <li key={t} className="flex items-center gap-2.5">
              <span className="h-1 w-1 rounded-full bg-brand-500" />
              {t}
            </li>
          ))}
        </ul>
      </div>

      {sp.error && (
        <div className="mb-3 rounded-lg border border-red-200 px-3.5 py-2.5 text-[13px] text-red-600">
          <p className="font-medium">{ERRORS[sp.error] ?? "로그인에 실패했어요."}</p>
          {sp.detail && <p className="mt-1 break-all font-mono text-[12px] text-red-400">{sp.detail}</p>}
        </div>
      )}
      <a href={`/api/auth/kakao?next=${encodeURIComponent(next)}`} className="btn w-full bg-kakao py-3.5 text-ink">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <path fill="#191919" d="M12 3C6.48 3 2 6.48 2 10.8c0 2.78 1.86 5.22 4.66 6.6l-.95 3.48c-.08.3.26.54.52.37l4.13-2.74c.54.06 1.08.09 1.64.09 5.52 0 10-3.48 10-7.8S17.52 3 12 3z" />
        </svg>
        카카오로 시작하기
      </a>
      <p className="mt-3 text-center text-[12px] text-ink-3">로그인할 때 &lsquo;카카오톡 메시지 전송&rsquo;에 동의하면 카톡 알림을 받아요</p>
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
