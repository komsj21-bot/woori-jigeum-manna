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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">알림</h1>
        {unread && (
          <form action={markAllRead}>
            <button className="text-sm text-stone-500 underline underline-offset-2">모두 읽음</button>
          </form>
        )}
      </div>
      <ul className="space-y-2">
        {items.map((n) => (
          <li key={n.id}>
            <Link
              href={n.meetingId ? `/meetings/${n.meetingId}` : "#"}
              className={`block rounded-2xl p-3.5 text-sm ring-1 ${n.readAt ? "bg-white text-stone-500 ring-stone-200" : "bg-brand-50 text-stone-800 ring-brand-100"}`}
            >
              <p>{n.message}</p>
              <p className="mt-1 text-xs text-stone-400">{formatDateTime(n.createdAt)}</p>
            </Link>
          </li>
        ))}
        {items.length === 0 && <li className="card py-8 text-center text-sm text-stone-500">아직 알림이 없어요.</li>}
      </ul>
    </div>
  );
}
