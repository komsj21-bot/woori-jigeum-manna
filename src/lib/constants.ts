// from/to: 커버 그라데이션, ink: 아이콘·글자 색, soft: 칩 배경
export const CATEGORIES = [
  { value: "book", label: "독서모임", from: "#efe7d8", to: "#cdb995", ink: "#5f4c2c", soft: "#f6f1e7" },
  { value: "hiking", label: "등산", from: "#e1ece3", to: "#9fbfa8", ink: "#2f5640", soft: "#eef5f0" },
  { value: "study", label: "스터디", from: "#e4e8f5", to: "#aab6dc", ink: "#33427a", soft: "#eff2fa" },
  { value: "wine", label: "와인모임", from: "#f3e1e4", to: "#c38f9b", ink: "#6b2638", soft: "#f9eef0" },
  { value: "exhibition", label: "전시회·공연", from: "#ece5f4", to: "#b9a5d6", ink: "#4f3a78", soft: "#f4f0fa" },
  { value: "exercise", label: "운동", from: "#fbe8db", to: "#eaa985", ink: "#84401d", soft: "#fdf2eb" },
  { value: "food", label: "맛집·카페", from: "#f7edd6", to: "#dcb76c", ink: "#6e5110", soft: "#fbf5e8" },
  { value: "travel", label: "여행", from: "#deeff4", to: "#93c3d6", ink: "#1f5466", soft: "#edf6f9" },
  { value: "hobby", label: "취미·공예", from: "#f4e4ed", to: "#d0a0bd", ink: "#6c3256", soft: "#f9eff5" },
  { value: "networking", label: "네트워킹", from: "#e6eaee", to: "#a9b6c1", ink: "#33424f", soft: "#f1f3f5" },
  { value: "etc", label: "기타", from: "#eeebe6", to: "#c4bdb1", ink: "#4a443b", soft: "#f5f3f0" },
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
