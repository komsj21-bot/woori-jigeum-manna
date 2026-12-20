// 나이는 출생연도 기준(올해 연도 - 출생연도)으로 계산합니다.
export function currentKstYear(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600 * 1000).getUTCFullYear();
}

export function ageOf(birthYear: number, now = new Date()) {
  return currentKstYear(now) - birthYear;
}

export function formatAgeRange(min: number | null, max: number | null) {
  if (min != null && max != null) return min === max ? `${min}세` : `${min}~${max}세`;
  if (min != null) return `${min}세 이상`;
  if (max != null) return `${max}세 이하`;
  return null;
}

export const AGE_MIN_LIMIT = 14;
export const AGE_MAX_LIMIT = 100;
