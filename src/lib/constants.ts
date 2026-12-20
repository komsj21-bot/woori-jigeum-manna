export const CATEGORIES = [
  { value: "book", label: "독서모임", emoji: "📚" },
  { value: "hiking", label: "등산", emoji: "⛰️" },
  { value: "study", label: "스터디", emoji: "✏️" },
  { value: "wine", label: "와인모임", emoji: "🍷" },
  { value: "exhibition", label: "전시회·공연", emoji: "🖼️" },
  { value: "exercise", label: "운동", emoji: "🏃" },
  { value: "food", label: "맛집·카페", emoji: "🍽️" },
  { value: "travel", label: "여행", emoji: "✈️" },
  { value: "hobby", label: "취미·공예", emoji: "🎨" },
  { value: "networking", label: "네트워킹", emoji: "🤝" },
  { value: "etc", label: "기타", emoji: "✨" },
] as const;

export type CategoryValue = (typeof CATEGORIES)[number]["value"];

export function categoryOf(value: string) {
  return CATEGORIES.find((c) => c.value === value) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const REGIONS = [
  "서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "세종",
  "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주",
] as const;

export const ONLINE_PLATFORMS = ["Zoom", "Google Meet", "디스코드", "카카오톡 보이스톡/페이스톡", "기타"] as const;

export const REPORT_REASONS = [
  "허위·사기 모임",
  "영리 목적·광고·다단계",
  "음란·성희롱",
  "욕설·비방·혐오",
  "노쇼·약속 불이행",
  "개인정보 노출",
  "기타",
] as const;
