import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { toKstLocalInput } from "@/lib/time";
import { MeetingForm } from "@/components/MeetingForm";

export default async function EditMeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/meetings/${id}/edit`);
  const m = await db.meeting.findUnique({ where: { id }, include: { dates: { orderBy: { startsAt: "asc" } } } });
  if (!m) notFound();
  if (m.hostId !== user.id || m.status === "CANCELED") redirect(`/meetings/${id}`);
  return (
    <MeetingForm
      defaults={{ now: toKstLocalInput(new Date()) }}
      initial={{
        meetingId: m.id,
        mode: m.mode,
        category: m.category,
        title: m.title,
        description: m.description,
        joinType: m.joinType,
        minMembers: m.minMembers,
        maxMembers: m.maxMembers,
        maleMax: m.maleMax,
        femaleMax: m.femaleMax,
        ageMin: m.ageMin,
        ageMax: m.ageMax,
        region: m.region,
        placeName: m.placeName,
        placeAddress: m.placeAddress,
        onlinePlatform: m.onlinePlatform,
        onlineUrl: m.onlineUrl,
        openChatUrl: m.openChatUrl,
        fee: m.fee,
        recruitStart: toKstLocalInput(m.recruitStart),
        recruitEnd: toKstLocalInput(m.recruitEnd),
        dates: m.dates.map((d) => ({ start: toKstLocalInput(d.startsAt), end: d.endsAt ? toKstLocalInput(d.endsAt) : "", memo: d.memo ?? "" })),
      }}
    />
  );
}
