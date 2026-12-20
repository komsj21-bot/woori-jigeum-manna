import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { ProfileForm } from "@/components/ProfileForm";
import { AGE_MAX_LIMIT, AGE_MIN_LIMIT, currentKstYear } from "@/lib/age";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string; next?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/me/profile");
  const sp = await searchParams;
  return (
    <div className="pt-5">
      {sp.welcome ? (
        <div className="mb-5">
          <h1 className="text-[22px] font-semibold leading-[1.4] tracking-[-0.03em]">
            반가워요, {user.nickname}님
            <br />
            프로필을 확인해 주세요
          </h1>
          <p className="mt-2 text-[13px] text-ink-3">성비나 나이 제한이 있는 모임에 참가하려면 성별과 출생연도가 필요해요</p>
        </div>
      ) : (
        <h1 className="mb-5 text-[22px] font-semibold tracking-[-0.03em]">내 정보 수정</h1>
      )}
      <ProfileForm
        user={{ nickname: user.nickname, gender: user.gender, birthYear: user.birthYear, bio: user.bio, notifyByKakao: user.notifyByKakao }}
        years={Array.from({ length: AGE_MAX_LIMIT - AGE_MIN_LIMIT + 1 }, (_, i) => currentKstYear() - AGE_MIN_LIMIT - i)}
        next={sp.next ?? (sp.welcome ? "/" : "/me")}
      />
    </div>
  );
}
