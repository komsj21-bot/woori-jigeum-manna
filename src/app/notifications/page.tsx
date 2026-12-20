import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { formatDateTime } from "@/lib/time";
import { markAllRead } from "@/app/actions";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/notifications");
  const items = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unread = items.some((n) => !n.readAt);
  return (
    <div className="pt-5">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-[22px] font-semibold tracking-[-0.03em]">알림</h1>
        {unread && (
          <form action={markAllRead}>
            <button className="text-[13px] text-ink-3">모두 읽음</button>
          </form>
        )}
      </div>
      <ul className="overflow-hidden rounded-2xl bg-white shadow-card">
        {items.map((n) => (
          <li key={n.id}>
            <Link href={n.meetingId ? `/meetings/${n.meetingId}` : "#"} className="flex gap-3 border-b border-line px-4 py-4 active:bg-fill-2">
              <span className={`mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-brand-500"}`} />
              <span className="min-w-0 flex-1">
                <span className={`block text-[14px] leading-relaxed ${n.readAt ? "text-ink-3" : "font-medium text-ink"}`}>{n.message}</span>
                <span className="mt-1 block text-[13px] text-ink-4">{formatDateTime(n.createdAt)}</span>
              </span>
            </Link>
          </li>
        ))}
        {items.length === 0 && <li className="py-16 text-center text-[14px] text-ink-3">아직 알림이 없어요</li>}
      </ul>
    </div>
  );
}
