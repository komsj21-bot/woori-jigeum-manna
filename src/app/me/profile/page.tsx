import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { ProfileForm } from "@/components/ProfileForm";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string; next?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/me/profile");
  const sp = await searchParams;
  return (
    <div className="space-y-4">
      {sp.welcome ? (
        <div>
          <h1 className="text-xl font-extrabold">반가워요, {user.nickname}님! 👋</h1>
          <p className="mt-1 text-sm text-stone-500">모임에서 보여질 정보를 확인해 주세요. 성비가 있는 모임에 참가하려면 성별이 필요해요.</p>
        </div>
      ) : (
        <h1 className="text-xl font-extrabold">내 정보 수정</h1>
      )}
      <ProfileForm
        user={{ nickname: user.nickname, gender: user.gender, bio: user.bio, notifyByKakao: user.notifyByKakao }}
        next={sp.next ?? (sp.welcome ? "/" : "/me")}
      />
    </div>
  );
}
