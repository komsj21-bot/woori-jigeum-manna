import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { toKstLocalInput } from "@/lib/time";
import { MeetingForm } from "@/components/MeetingForm";

export default async function NewMeetingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/meetings/new");
  if (user.isBanned) {
    return <p className="py-20 text-center text-[15px] text-ink-3">이용이 제한된 계정이에요.</p>;
  }
  return (
    <div>
      {!user.gender && (
        <p className="mt-2 rounded-lg border border-line px-3.5 py-2.5 text-[12px] text-ink-3">
          성비 조건을 쓰려면 <Link href="/me/profile?next=/meetings/new" className="font-medium text-ink underline underline-offset-2">내 정보</Link>에서 성별을 먼저 설정해 주세요.
        </p>
      )}
      <MeetingForm defaults={{ now: toKstLocalInput(new Date()) }} />
    </div>
  );
}
