"use client";

import { useActionState } from "react";
import { updateProfile, type FormState } from "@/app/actions";

export function ProfileForm({
  user,
  next,
  years,
}: {
  user: { nickname: string; gender: "MALE" | "FEMALE" | null; birthYear: number | null; bio: string | null; notifyByKakao: boolean };
  years: number[];
  next: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  return (
    <form action={action} className="space-y-7">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="nickname">닉네임</label>
        <input id="nickname" name="nickname" className="input" maxLength={20} required defaultValue={user.nickname} />
      </div>
      <div>
        <span className="label">성별</span>
        <div className="flex gap-2">
          {[
            ["MALE", "남성"],
            ["FEMALE", "여성"],
            ["", "선택 안 함"],
          ].map(([v, l]) => (
            <label key={l} className="flex-1 cursor-pointer">
              <input type="radio" name="gender" value={v} defaultChecked={(user.gender ?? "") === v} className="peer sr-only" />
              <span className="block rounded-[10px] border border-line py-3 text-center text-[14px] font-medium text-ink-2 transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white">
                {l}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-[13px] text-ink-3">성비가 정해진 모임의 인원 계산에만 쓰여요</p>
      </div>
      <div>
        <label className="label" htmlFor="birthYear">출생연도</label>
        <select id="birthYear" name="birthYear" className="input" defaultValue={user.birthYear ?? ""}>
          <option value="">선택 안 함</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}년
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[13px] text-ink-3">나이 제한이 있는 모임에 참가할 때만 쓰여요. 다른 사람에게는 보이지 않아요.</p>
      </div>
      <div>
        <label className="label" htmlFor="bio">한 줄 소개</label>
        <input id="bio" name="bio" className="input" maxLength={200} defaultValue={user.bio ?? ""} placeholder="예) 주말마다 산에 가는 직장인" />
      </div>
      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line px-4 py-3.5">
        <span>
          <span className="block text-[14px] font-semibold">카카오톡 알림</span>
          <span className="text-[13px] text-ink-3">나와의 채팅으로 모임 소식을 받아요</span>
        </span>
        <input type="checkbox" name="notifyByKakao" defaultChecked={user.notifyByKakao} className="peer sr-only" />
        <span className="relative h-6 w-10 shrink-0 rounded-full bg-line transition after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-ink peer-checked:after:translate-x-4" aria-hidden />
      </label>
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md bg-white px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
        {state?.error && <p className="mb-2 rounded-lg border border-red-200 px-3.5 py-2.5 text-[13px] font-medium text-red-600">{state.error}</p>}
        {state?.ok && <p className="mb-2 rounded-lg border border-brand-200 bg-brand-50/60 px-3.5 py-2.5 text-[13px] font-medium text-brand-600">{state.ok}</p>}
        <button className="btn-primary w-full py-3.5" disabled={pending}>
          {pending ? "저장하고 있어요…" : "저장하기"}
        </button>
      </div>
    </form>
  );
}
