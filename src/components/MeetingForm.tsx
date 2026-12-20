"use client";

import { useActionState, useState } from "react";
import { saveMeeting, type FormState } from "@/app/actions";
import { CATEGORIES, ONLINE_PLATFORMS, REGIONS } from "@/lib/constants";
import { Icon } from "@/components/Icons";

export type MeetingFormValues = {
  meetingId?: string;
  mode?: "OFFLINE" | "ONLINE";
  category?: string;
  title?: string;
  description?: string;
  joinType?: "FIRST_COME" | "APPROVAL";
  minMembers?: number;
  maxMembers?: number;
  maleMax?: number | null;
  femaleMax?: number | null;
  ageMin?: number | null;
  ageMax?: number | null;
  region?: string | null;
  placeName?: string | null;
  placeAddress?: string | null;
  onlinePlatform?: string | null;
  onlineUrl?: string | null;
  openChatUrl?: string | null;
  fee?: string | null;
  recruitStart?: string;
  recruitEnd?: string;
  dates?: { start: string; end: string; memo: string }[];
};

type DateRow = { key: number; start: string; end: string; memo: string };

export function MeetingForm({ initial, defaults }: { initial?: MeetingFormValues; defaults: { now: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMeeting, undefined);
  const editing = Boolean(initial?.meetingId);
  const [mode, setMode] = useState<"OFFLINE" | "ONLINE" | null>(initial?.mode ?? null);
  const [category, setCategory] = useState(initial?.category ?? "");
  const [useGender, setUseGender] = useState(initial?.maleMax != null);
  const [useAge, setUseAge] = useState(initial?.ageMin != null || initial?.ageMax != null);
  const [dates, setDates] = useState<DateRow[]>(
    (initial?.dates?.length ? initial.dates : [{ start: "", end: "", memo: "" }]).map((d, i) => ({ ...d, key: i })),
  );
  const [nextKey, setNextKey] = useState(dates.length);

  const addDate = () => {
    const last = dates[dates.length - 1];
    let start = "";
    if (last?.start) {
      // 직전 날짜에서 일주일 뒤를 기본값으로 제안
      const d = new Date(`${last.start}:00Z`);
      d.setUTCDate(d.getUTCDate() + 7);
      start = d.toISOString().slice(0, 16);
    }
    setDates([...dates, { key: nextKey, start, end: "", memo: "" }]);
    setNextKey(nextKey + 1);
  };
  const updateDate = (key: number, patch: Partial<DateRow>) => setDates(dates.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  const removeDate = (key: number) => setDates(dates.filter((d) => d.key !== key));

  if (!mode) {
    return (
      <div className="pt-5">
        <p className="text-[12px] font-medium text-ink-3">새 모임</p>
        <h1 className="mt-2 text-[24px] font-semibold leading-[1.35] tracking-[-0.03em]">
          어떤 모임을
          <br />
          열어 볼까요?
        </h1>
        <div className="mt-8 space-y-2.5">
          {[
            { v: "OFFLINE" as const, e: "people", t: "오프라인 모임", d: "장소를 정해서 직접 만나요" },
            { v: "ONLINE" as const, e: "monitor", t: "온라인 모임", d: "Zoom, 구글 밋, 디스코드로 만나요" },
          ].map((o) => (
            <button
              key={o.v}
              type="button"
              onClick={() => setMode(o.v)}
              className="flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left shadow-card transition active:scale-[0.99]"
            >
              <span
                className="flex h-14 w-14 items-center justify-center rounded-xl"
                style={o.v === "OFFLINE" ? { background: "linear-gradient(140deg,#fbe8db,#eaa985)", color: "#84401d" } : { background: "linear-gradient(140deg,#e4e8f5,#aab6dc)", color: "#33427a" }}
              >
                <Icon name={o.e} size={24} />
              </span>
              <span className="flex-1">
                <b className="block text-[15px] font-semibold">{o.t}</b>
                <span className="text-[13px] text-ink-3">{o.d}</span>
              </span>
              <Icon name="chevron" size={18} className="text-ink-4" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="pt-2">
      <input type="hidden" name="mode" value={mode} />
      {initial?.meetingId && <input type="hidden" name="meetingId" value={initial.meetingId} />}
      <input type="hidden" name="dates" value={JSON.stringify(dates.map(({ start, end, memo }) => ({ start, end, memo })))} />

      <div className="flex items-start justify-between pb-5 pt-5">
        <h1 className="text-[22px] font-semibold tracking-[-0.03em]">{editing ? "모임 수정" : "모임 만들기"}</h1>
        <button
          type="button"
          onClick={() => setMode(mode === "OFFLINE" ? "ONLINE" : "OFFLINE")}
          className="mt-0.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-2 shadow-card"
        >
          {mode === "ONLINE" ? "온라인" : "오프라인"} · 바꾸기
        </button>
      </div>

      <Section title="주제">
        <input type="hidden" name="category" value={category} />
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-[12px] font-semibold ring-2 transition active:scale-[0.97] ${category === c.value ? "ring-ink" : "ring-transparent"}`}
              style={{ background: c.soft, color: c.ink }}
            >
              <Icon name={c.value} size={20} />
              {c.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="기본 정보">
        <Field label="모임 이름">
          <input name="title" className="input" maxLength={60} required defaultValue={initial?.title} placeholder="예) 토요일 아침 북한산 같이 올라요" />
        </Field>
        <Field label="모임 소개">
          <textarea
            name="description"
            className="input min-h-32"
            maxLength={3000}
            required
            defaultValue={initial?.description}
            placeholder="어떤 모임인지, 누구와 함께하고 싶은지, 준비물 등을 적어 주세요."
          />
        </Field>
      </Section>

      <Section title="인원">
        <div className="grid grid-cols-2 gap-3">
          <Field label="최소 인원" hint="이만큼 모여야 확정할 수 있어요">
            <input name="minMembers" type="number" inputMode="numeric" min={2} max={300} className="input" required defaultValue={initial?.minMembers ?? 3} />
          </Field>
          <Field label="최대 인원" hint="모임장 포함">
            <input name="maxMembers" type="number" inputMode="numeric" min={2} max={300} className="input" required defaultValue={initial?.maxMembers ?? 8} />
          </Field>
        </div>
        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-fill-2 px-4 py-3 text-[14px] font-medium">
          성비 정하기
          <input type="checkbox" name="useGender" checked={useGender} onChange={(e) => setUseGender(e.target.checked)} className="peer sr-only" />
          <span className="relative h-6 w-10 rounded-full bg-line transition after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-ink peer-checked:after:translate-x-4" aria-hidden />
        </label>
        {useGender && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="남성 최대">
              <input name="maleMax" type="number" inputMode="numeric" min={0} className="input" defaultValue={initial?.maleMax ?? 4} />
            </Field>
            <Field label="여성 최대">
              <input name="femaleMax" type="number" inputMode="numeric" min={0} className="input" defaultValue={initial?.femaleMax ?? 4} />
            </Field>
          </div>
        )}
        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-fill-2 px-4 py-3 text-[14px] font-medium">
          나이 제한
          <input type="checkbox" name="useAge" checked={useAge} onChange={(e) => setUseAge(e.target.checked)} className="peer sr-only" />
          <span className="relative h-6 w-10 rounded-full bg-line transition after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-ink peer-checked:after:translate-x-4" aria-hidden />
        </label>
        {useAge && (
          <div>
            <div className="flex items-center gap-2">
              <input name="ageMin" type="number" inputMode="numeric" min={14} max={100} className="input text-center" placeholder="최소" defaultValue={initial?.ageMin ?? 20} />
              <span className="shrink-0 text-ink-3">세 ~</span>
              <input name="ageMax" type="number" inputMode="numeric" min={14} max={100} className="input text-center" placeholder="최대" defaultValue={initial?.ageMax ?? ""} />
              <span className="shrink-0 text-ink-3">세</span>
            </div>
            <p className="mt-1.5 text-[13px] text-ink-3">출생연도 기준 나이예요. 한쪽만 적으면 이상/이하로 정해져요.</p>
          </div>
        )}
        <Field label="참가 방식">
          <select name="joinType" className="input" defaultValue={initial?.joinType ?? "FIRST_COME"}>
            <option value="FIRST_COME">선착순 (신청 즉시 참가)</option>
            <option value="APPROVAL">승인제 (모임장이 승인)</option>
          </select>
        </Field>
      </Section>

      <Section title="날짜">
        <p className="-mt-2 text-[13px] text-ink-3">여러 번 만나는 모임이면 날짜를 추가하세요</p>
        <div className="space-y-3">
          {dates.map((d, i) => (
            <div key={d.key} className="rounded-xl bg-fill-2 p-4">
              <div className="mb-3 flex items-center justify-between text-[14px] font-semibold">
                <span>{dates.length > 1 ? `${i + 1}회차` : "모임 일시"}</span>
                {dates.length > 1 && (
                  <button type="button" onClick={() => removeDate(d.key)} className="text-[14px] font-medium text-ink-3">
                    삭제
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2">
                <label className="text-[13px] font-medium text-ink-3">
                  시작
                  <input type="datetime-local" className="input mt-1 bg-white" required value={d.start} min={defaults.now} onChange={(e) => updateDate(d.key, { start: e.target.value })} />
                </label>
                <label className="text-[13px] font-medium text-ink-3">
                  종료 (선택)
                  <input type="datetime-local" className="input mt-1 bg-white" value={d.end} min={d.start || defaults.now} onChange={(e) => updateDate(d.key, { end: e.target.value })} />
                </label>
                <input className="input bg-white" placeholder="메모 (선택) 예) 1장~3장 읽어오기" value={d.memo} maxLength={100} onChange={(e) => updateDate(d.key, { memo: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={addDate} className="btn-soft w-full" disabled={dates.length >= 30}>
          ＋ 날짜 추가
        </button>
      </Section>

      {mode === "OFFLINE" ? (
        <Section title="장소">
          <Field label="지역">
            <select name="region" className="input" required defaultValue={initial?.region ?? ""}>
              <option value="" disabled>
                지역 선택
              </option>
              {REGIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
          <Field label="장소 이름">
            <input name="placeName" className="input" required defaultValue={initial?.placeName ?? ""} placeholder="예) 북한산 우이역 2번 출구" />
          </Field>
          <Field label="주소 (선택)">
            <input name="placeAddress" className="input" defaultValue={initial?.placeAddress ?? ""} placeholder="지도 검색이 되도록 주소를 적어 주세요" />
          </Field>
        </Section>
      ) : (
        <Section title="온라인 접속">
          <Field label="플랫폼">
            <select name="onlinePlatform" className="input" required defaultValue={initial?.onlinePlatform ?? ""}>
              <option value="" disabled>
                선택
              </option>
              {ONLINE_PLATFORMS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="접속 링크 (선택)" hint="참가가 확정된 사람에게만 보여요">
            <input name="onlineUrl" type="url" className="input" defaultValue={initial?.onlineUrl ?? ""} placeholder="https://zoom.us/j/..." />
          </Field>
        </Section>
      )}

      <Section title="모집 기간">
        <div className="grid grid-cols-1 gap-3">
          <Field label="모집 시작">
            <input name="recruitStart" type="datetime-local" className="input" required defaultValue={initial?.recruitStart ?? defaults.now} />
          </Field>
          <Field label="모집 마감" hint="마감까지 최소 인원이 안 모이면 자동으로 취소돼요">
            <input name="recruitEnd" type="datetime-local" className="input" required defaultValue={initial?.recruitEnd} />
          </Field>
        </div>
      </Section>

      <Section title="기타">
        <Field label="카카오톡 오픈채팅 링크 (선택)" hint="참가가 확정된 사람에게만 보여요">
          <input name="openChatUrl" type="url" className="input" defaultValue={initial?.openChatUrl ?? ""} placeholder="https://open.kakao.com/o/..." />
        </Field>
        <Field label="참가비 (선택)">
          <input name="fee" className="input" maxLength={50} defaultValue={initial?.fee ?? ""} placeholder="예) 무료, 1만원(대관비), 각자 계산" />
        </Field>
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-line/60 bg-white px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
        {state?.error && <p className="mb-2 rounded-lg border border-red-200 px-3.5 py-2.5 text-[13px] font-medium text-red-600">{state.error}</p>}
        <button className="btn-primary w-full py-3.5" disabled={pending}>
          {pending ? "저장하고 있어요…" : editing ? "수정 완료" : "모임 열기"}
        </button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card mb-3 space-y-4">
      <h2 className="text-[16px] font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
      {hint && <p className="mt-1.5 text-[13px] text-ink-3">{hint}</p>}
    </div>
  );
}
