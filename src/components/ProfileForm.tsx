"use client";

import { useActionState } from "react";
import { updateProfile, type FormState } from "@/app/actions";

export function ProfileForm({
  user,
  next,
}: {
  user: { nickname: string; gender: "MALE" | "FEMALE" | null; bio: string | null; notifyByKakao: boolean };
  next: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  return (
    <form action={action} className="card space-y-4">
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
              <span className="block rounded-xl py-2.5 text-center text-sm font-medium ring-1 ring-stone-200 peer-checked:bg-brand-50 peer-checked:text-brand-700 peer-checked:ring-brand-500">
                {l}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-stone-500">성비가 정해진 모임의 인원 계산에만 쓰여요.</p>
      </div>
      <div>
        <label className="label" htmlFor="bio">한 줄 소개</label>
        <input id="bio" name="bio" className="input" maxLength={200} defaultValue={user.bio ?? ""} placeholder="예) 주말마다 산에 가는 직장인" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="notifyByKakao" defaultChecked={user.notifyByKakao} className="h-4 w-4 accent-brand-500" />
        카카오톡으로 알림 받기 (나와의 채팅)
      </label>
      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{state.error}</p>}
      {state?.ok && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.ok}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "저장 중…" : "저장"}
      </button>
    </form>
  );
}
