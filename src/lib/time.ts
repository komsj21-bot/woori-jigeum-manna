// 모든 시간은 한국 시간(Asia/Seoul) 기준으로 입력받고 표시합니다.
const TZ = "Asia/Seoul";

/** <input type="datetime-local"> 값("2026-12-24T19:00")을 한국시간으로 해석 */
export function parseKstLocal(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00+09:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date → datetime-local 입력값(한국시간) */
export function toKstLocalInput(date: Date): string {
  const k = new Date(date.getTime() + 9 * 3600 * 1000);
  return k.toISOString().slice(0, 16);
}

export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: TZ,
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatTime(date: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: TZ,
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

export function sameKstDay(a: Date, b: Date) {
  return toKstLocalInput(a).slice(0, 10) === toKstLocalInput(b).slice(0, 10);
}
