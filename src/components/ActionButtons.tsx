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
  if (state.error) return <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{state.error}</p>;
  if (state.ok) return <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.ok}</p>;
  return null;
}

export function JoinForm({ meetingId, approval }: { meetingId: string; approval: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(joinMeeting.bind(null, meetingId), undefined);
  return (
    <form action={action}>
      {approval && (
        <textarea name="message" maxLength={300} className="input mb-2 min-h-20" placeholder="모임장에게 간단한 인사나 소개를 남겨 주세요 (선택)" />
      )}
      <button className="btn-primary w-full py-3.5 text-base" disabled={pending}>
        {pending ? "처리 중…" : approval ? "참가 신청하기" : "참가하기"}
      </button>
      <Msg state={state} />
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
      <div className="rounded-xl bg-stone-50 p-3 text-sm ring-1 ring-stone-200">
        <p className="mb-2">{confirmText}</p>
        <div className="flex gap-2">
          <button type="button" className="btn-outline flex-1" onClick={() => setAsking(false)}>
            아니요
          </button>
          <button
            type="button"
            className={`${className} flex-1`}
            disabled={pending}
            onClick={() =>
              start(async () => {
                setState(await run());
                setAsking(false);
              })
            }
          >
            {pending ? "처리 중…" : "네"}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <button
        type="button"
        className={`${className} w-full`}
        disabled={pending}
        onClick={() => (confirmText ? setAsking(true) : start(async () => setState(await run())))}
      >
        {pending ? "처리 중…" : label}
      </button>
      <Msg state={state} />
    </div>
  );
}

export function LeaveButton({ meetingId, pending }: { meetingId: string; pending: boolean }) {
  return (
    <ActionButton
      run={() => leaveMeeting(meetingId)}
      label={pending ? "신청 취소" : "참가 취소"}
      className="btn-outline"
      confirmText={pending ? "참가 신청을 취소할까요?" : "참가를 취소할까요? 모임장에게 알림이 가요."}
    />
  );
}

export function ConfirmButton({ meetingId, ready }: { meetingId: string; ready: boolean }) {
  return (
    <ActionButton
      run={() => confirmMeeting(meetingId)}
      label="✅ 모임 확정하기"
      className={ready ? "btn-primary" : "btn-outline"}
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
          className="rounded-lg px-2.5 py-1 text-xs font-semibold text-stone-500 ring-1 ring-stone-300"
        >
          거절
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => setState(await decideParticipant(participationId, true)))}
          className="rounded-lg bg-brand-500 px-2.5 py-1 text-xs font-semibold text-white"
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
    <form action={action} className="rounded-xl bg-red-50/50 p-3 ring-1 ring-red-200">
      <p className="mb-2 text-sm font-semibold text-red-700">모임을 취소하면 참가자 모두에게 알림이 가요.</p>
      <input name="reason" required maxLength={200} className="input" placeholder="취소 사유 (예: 개인 사정, 기상 악화)" />
      <div className="mt-2 flex gap-2">
        <button type="button" className="btn-outline flex-1" onClick={() => setOpen(false)}>
          닫기
        </button>
        <button className="btn flex-1 bg-red-600 text-white" disabled={pending}>
          {pending ? "처리 중…" : "취소 확정"}
        </button>
      </div>
      <Msg state={state} />
    </form>
  );
}

export function ReportButton({
  targetType,
  meetingId,
  reportedUserId,
  label = "신고",
  className = "text-xs text-stone-400 hover:text-red-500",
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setOpen(false)}>
          <form
            action={action}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 sm:rounded-3xl"
          >
            <h3 className="text-lg font-bold">{targetType === "USER" ? "회원 신고" : "모임 신고"}</h3>
            <input type="hidden" name="targetType" value={targetType} />
            {meetingId && <input type="hidden" name="meetingId" value={meetingId} />}
            {reportedUserId && <input type="hidden" name="reportedUserId" value={reportedUserId} />}
            {state?.ok ? (
              <>
                <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{state.ok}</p>
                <button type="button" className="btn-outline w-full" onClick={() => setOpen(false)}>
                  닫기
                </button>
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  {REPORT_REASONS.map((r) => (
                    <label key={r} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-stone-50">
                      <input type="radio" name="reason" value={r} required className="accent-red-500" />
                      {r}
                    </label>
                  ))}
                </div>
                <textarea name="detail" maxLength={1000} className="input min-h-20" placeholder="자세한 내용 (선택)" />
                {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
                <div className="flex gap-2">
                  <button type="button" className="btn-outline flex-1" onClick={() => setOpen(false)}>
                    취소
                  </button>
                  <button className="btn flex-1 bg-red-600 text-white" disabled={pending}>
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
