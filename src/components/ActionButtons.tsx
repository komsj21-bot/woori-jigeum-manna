"use client";

import { useActionState, useState, useTransition } from "react";
import {
  cancelMeeting,
  confirmMeeting,
  decideParticipant,
  joinMeeting,
  leaveMeeting,
  submitReport,
  type FormState,
} from "@/app/actions";
import { REPORT_REASONS } from "@/lib/constants";

function Msg({ state }: { state: FormState }) {
  if (!state) return null;
  if (state.error) return <p className="mb-2 rounded-lg border border-red-200 px-3.5 py-2.5 text-[13px] font-medium text-red-600">{state.error}</p>;
  if (state.ok) return <p className="mb-2 rounded-lg border border-brand-200 bg-brand-50/60 px-3.5 py-2.5 text-[13px] font-medium text-brand-600">{state.ok}</p>;
  return null;
}

export function JoinForm({ meetingId, approval }: { meetingId: string; approval: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(joinMeeting.bind(null, meetingId), undefined);
  const [open, setOpen] = useState(false);
  if (approval && !open) {
    return (
      <div>
        <Msg state={state} />
        <button type="button" className="btn-primary w-full py-3.5" onClick={() => setOpen(true)}>
          참가 신청하기
        </button>
      </div>
    );
  }
  return (
    <form action={action}>
      {approval && (
        <>
          <p className="mb-2 text-[15px] font-semibold">모임장에게 한마디</p>
          <textarea name="message" maxLength={300} className="input mb-3 min-h-24 resize-none" placeholder="간단한 인사나 소개를 남겨 주세요 (선택)" autoFocus />
        </>
      )}
      <Msg state={state} />
      <div className="flex gap-2">
        {approval && (
          <button type="button" className="btn-outline w-24 py-3.5" onClick={() => setOpen(false)}>
            닫기
          </button>
        )}
        <button className="btn-primary flex-1 py-3.5" disabled={pending}>
          {pending ? "잠시만요…" : approval ? "신청 보내기" : "참가하기"}
        </button>
      </div>
    </form>
  );
}

/** 결과 메시지를 보여주는 단순 버튼 */
function ActionButton({
  run,
  label,
  className,
  confirmText,
}: {
  run: () => Promise<FormState>;
  label: string;
  className: string;
  confirmText?: string;
}) {
  const [state, setState] = useState<FormState>();
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);

  if (asking && confirmText) {
    return (
      <div>
        <p className="mb-3 text-[14px] font-medium text-ink">{confirmText}</p>
        <div className="flex gap-2">
          <button type="button" className="btn-outline w-24 py-3.5" onClick={() => setAsking(false)}>
            아니요
          </button>
          <button
            type="button"
            className={`${className} flex-1 py-3.5`}
            disabled={pending}
            onClick={() =>
              start(async () => {
                setState(await run());
                setAsking(false);
              })
            }
          >
            {pending ? "잠시만요…" : "네, 할게요"}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <Msg state={state} />
      <button
        type="button"
        className={`${className} w-full`}
        disabled={pending}
        onClick={() => (confirmText ? setAsking(true) : start(async () => setState(await run())))}
      >
        {pending ? "잠시만요…" : label}
      </button>
    </div>
  );
}

export function LeaveButton({ meetingId, pending }: { meetingId: string; pending: boolean }) {
  return (
    <ActionButton
      run={() => leaveMeeting(meetingId)}
      label={pending ? "신청 취소하기" : "참가 취소하기"}
      className="btn-outline"
      confirmText={pending ? "참가 신청을 취소할까요?" : "참가를 취소할까요? 모임장에게 알림이 가요."}
    />
  );
}

export function ConfirmButton({ meetingId }: { meetingId: string }) {
  return (
    <ActionButton
      run={() => confirmMeeting(meetingId)}
      label="모임 확정하기"
      className="btn-primary py-3.5"
      confirmText="모임을 확정할까요? 참가자 모두에게 확정 알림이 가요."
    />
  );
}

export function DecideButtons({ participationId }: { participationId: string }) {
  const [state, setState] = useState<FormState>();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col items-end">
      <div className="flex gap-1.5">
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => setState(await decideParticipant(participationId, false)))}
          className="rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-medium text-ink-2"
        >
          거절
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => setState(await decideParticipant(participationId, true)))}
          className="rounded-lg bg-ink px-2.5 py-1.5 text-[12px] font-medium text-white"
        >
          승인
        </button>
      </div>
      {state?.error && <p className="mt-1 text-xs text-red-600">{state.error}</p>}
    </div>
  );
}

export function CancelMeetingForm({ meetingId }: { meetingId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(cancelMeeting.bind(null, meetingId), undefined);
  if (!open) {
    return (
      <button type="button" className="btn-danger w-full" onClick={() => setOpen(true)}>
        모임 취소하기
      </button>
    );
  }
  return (
    <form action={action} className="rounded-xl border border-line p-4">
      <p className="text-[15px] font-semibold">모임을 취소할까요?</p>
      <p className="mb-3 mt-0.5 text-[13px] text-ink-3">참가자 모두에게 취소 알림이 가요.</p>
      <input name="reason" required maxLength={200} className="input" placeholder="취소 사유 (예: 개인 사정, 기상 악화)" />
      <div className="mt-3">
        <Msg state={state} />
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn-outline w-24" onClick={() => setOpen(false)}>
          닫기
        </button>
        <button className="btn flex-1 bg-red-600 text-white" disabled={pending}>
          {pending ? "잠시만요…" : "모임 취소"}
        </button>
      </div>
    </form>
  );
}

export function ReportButton({
  targetType,
  meetingId,
  reportedUserId,
  label = "신고",
  className = "text-[13px] text-ink-4 hover:text-red-500",
}: {
  targetType: "MEETING" | "USER";
  meetingId?: string;
  reportedUserId?: string;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(submitReport, undefined);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={() => setOpen(false)}>
          <form
            action={action}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-t-2xl bg-white px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3"
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-line" />
            <h3 className="text-[18px] font-semibold tracking-tight">{targetType === "USER" ? "이 회원을 신고할까요?" : "이 모임을 신고할까요?"}</h3>
            <input type="hidden" name="targetType" value={targetType} />
            {meetingId && <input type="hidden" name="meetingId" value={meetingId} />}
            {reportedUserId && <input type="hidden" name="reportedUserId" value={reportedUserId} />}
            {state?.ok ? (
              <>
                <p className="rounded-lg border border-line px-4 py-3.5 text-[14px] text-ink-2">{state.ok}</p>
                <button type="button" className="btn-primary w-full py-3.5" onClick={() => setOpen(false)}>
                  확인
                </button>
              </>
            ) : (
              <>
                <div className="rounded-xl border border-line">
                  {REPORT_REASONS.map((r) => (
                    <label key={r} className="flex cursor-pointer items-center justify-between border-b border-line px-4 py-3 text-[14px] last:border-0 has-[:checked]:font-semibold">
                      {r}
                      <input type="radio" name="reason" value={r} required className="h-4 w-4 accent-[#141518]" />
                    </label>
                  ))}
                </div>
                <textarea name="detail" maxLength={1000} className="input min-h-20 resize-none" placeholder="자세한 내용 (선택)" />
                {state?.error && <p className="text-[14px] text-red-500">{state.error}</p>}
                <div className="flex gap-2">
                  <button type="button" className="btn-outline w-24 py-3.5" onClick={() => setOpen(false)}>
                    닫기
                  </button>
                  <button className="btn flex-1 bg-red-600 py-3.5 text-white" disabled={pending}>
                    {pending ? "접수 중…" : "신고하기"}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}

export function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-line bg-white px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
      {children}
    </div>
  );
}
