"use client";

import { useActionState, useState } from "react";
import { saveMeeting, type FormState } from "@/app/actions";
import { CATEGORIES, ONLINE_PLATFORMS, REGIONS } from "@/lib/constants";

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
      <div className="space-y-4">
        <h1 className="text-xl font-extrabold">어떤 모임을 열까요?</h1>
        <button type="button" onClick={() => setMode("OFFLINE")} className="card flex w-full items-center gap-4 text-left hover:ring-brand-300">
          <span className="text-4xl">🤝</span>
          <span>
            <b className="block text-lg">오프라인 모임</b>
            <span className="text-sm text-stone-500">장소를 정해 직접 만나요</span>
          </span>
        </button>
        <button type="button" onClick={() => setMode("ONLINE")} className="card flex w-full items-center gap-4 text-left hover:ring-brand-300">
          <span className="text-4xl">💻</span>
          <span>
            <b className="block text-lg">온라인 모임</b>
            <span className="text-sm text-stone-500">Zoom, 구글 밋, 디스코드 등으로 만나요</span>
          </span>
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="mode" value={mode} />
      {initial?.meetingId && <input type="hidden" name="meetingId" value={initial.meetingId} />}
      <input type="hidden" name="dates" value={JSON.stringify(dates.map(({ start, end, memo }) => ({ start, end, memo })))} />

      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">{editing ? "모임 수정" : "모임 만들기"}</h1>
        <button
          type="button"
          onClick={() => setMode(mode === "OFFLINE" ? "ONLINE" : "OFFLINE")}
          className={`chip px-3 py-1.5 text-sm ${mode === "ONLINE" ? "bg-violet-50 text-violet-700" : "bg-amber-50 text-amber-700"}`}
        >
          {mode === "ONLINE" ? "💻 온라인" : "🤝 오프라인"} · 바꾸기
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
              className={`rounded-xl px-2 py-2.5 text-sm font-medium ring-1 ${category === c.value ? "bg-brand-50 text-brand-700 ring-brand-500" : "bg-white text-stone-600 ring-stone-200"}`}
            >
              <span className="block text-xl">{c.emoji}</span>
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
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="useGender" checked={useGender} onChange={(e) => setUseGender(e.target.checked)} className="h-4 w-4 accent-brand-500" />
          성비 정하기 (선택)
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
        <Field label="참가 방식">
          <select name="joinType" className="input" defaultValue={initial?.joinType ?? "FIRST_COME"}>
            <option value="FIRST_COME">선착순 (신청 즉시 참가)</option>
            <option value="APPROVAL">승인제 (모임장이 승인)</option>
          </select>
        </Field>
      </Section>

      <Section title="날짜">
        <p className="-mt-1 text-xs text-stone-500">여러 번 만나는 모임이면 날짜를 추가하세요. (한국 시간 기준)</p>
        <div className="space-y-3">
          {dates.map((d, i) => (
            <div key={d.key} className="rounded-xl bg-stone-50 p-3 ring-1 ring-stone-200">
              <div className="mb-2 flex items-center justify-between text-sm font-semibold">
                <span>{dates.length > 1 ? `${i + 1}회차` : "모임 일시"}</span>
                {dates.length > 1 && (
                  <button type="button" onClick={() => removeDate(d.key)} className="text-xs text-red-500">
                    삭제
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2">
                <label className="text-xs text-stone-500">
                  시작
                  <input type="datetime-local" className="input mt-1" required value={d.start} min={defaults.now} onChange={(e) => updateDate(d.key, { start: e.target.value })} />
                </label>
                <label className="text-xs text-stone-500">
                  종료 (선택)
                  <input type="datetime-local" className="input mt-1" value={d.end} min={d.start || defaults.now} onChange={(e) => updateDate(d.key, { end: e.target.value })} />
                </label>
                <input className="input" placeholder="메모 (선택) 예) 1장~3장 읽어오기" value={d.memo} maxLength={100} onChange={(e) => updateDate(d.key, { memo: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={addDate} className="btn-outline w-full" disabled={dates.length >= 30}>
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

      {state?.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{state.error}</p>}

      <div className="sticky bottom-4 z-10">
        <button className="btn-primary w-full py-3.5 text-base shadow-lg shadow-brand-500/20" disabled={pending}>
          {pending ? "저장 중…" : editing ? "수정 완료" : "모임 열기"}
        </button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-3">
      <h2 className="font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="label">{label}</span>
      {children}
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}
