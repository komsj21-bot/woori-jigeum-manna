import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { ProfileForm } from "@/components/ProfileForm";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string; next?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/me/profile");
  const sp = await searchParams;
  return (
    <div className="pt-4">
      {sp.welcome ? (
        <div className="mb-8">
          <h1 className="text-[26px] font-bold leading-[1.35] tracking-tight">
            반가워요, {user.nickname}님
            <br />
            프로필을 확인해 주세요
          </h1>
          <p className="mt-2 text-[15px] text-ink-3">성비가 정해진 모임에 참가하려면 성별이 필요해요</p>
        </div>
      ) : (
        <h1 className="mb-8 text-[26px] font-bold tracking-tight">내 정보 수정</h1>
      )}
      <ProfileForm
        user={{ nickname: user.nickname, gender: user.gender, bio: user.bio, notifyByKakao: user.notifyByKakao }}
        next={sp.next ?? (sp.welcome ? "/" : "/me")}
      />
    </div>
  );
}
