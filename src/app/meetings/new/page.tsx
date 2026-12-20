import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { toKstLocalInput } from "@/lib/time";
import { MeetingForm } from "@/components/MeetingForm";

export default async function NewMeetingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/meetings/new");
  if (user.isBanned) {
    return <p className="card text-center text-stone-600">이용이 제한된 계정이에요.</p>;
  }
  return (
    <div className="space-y-3">
      {!user.gender && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          성비 조건을 쓰려면 <Link href="/me/profile?next=/meetings/new" className="font-semibold underline">내 정보</Link>에서 성별을 먼저 설정해 주세요.
        </p>
      )}
      <MeetingForm defaults={{ now: toKstLocalInput(new Date()) }} />
    </div>
  );
}
