// 얇은 선 아이콘 (24x24, stroke 기반)
type P = { size?: number; className?: string; strokeWidth?: number };

function Svg({ size = 20, className, strokeWidth = 1.6, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {children}
    </svg>
  );
}

const paths: Record<string, React.ReactNode> = {
  book: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5v-15Z" />
      <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5v-15Z" />
    </>
  ),
  hiking: (
    <>
      <path d="m3 20 6.5-11 4 6.5L16 12l5 8H3Z" />
      <path d="m8 11.5 1.5 1.5 1.5-1.5" />
    </>
  ),
  study: (
    <>
      <path d="M15.5 4.5 19.5 8.5 9 19H5v-4L15.5 4.5Z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  wine: (
    <>
      <path d="M8 3h8l-.6 5.5a3.4 3.4 0 0 1-6.8 0L8 3Z" />
      <path d="M12 12v8M8.5 20h7" />
    </>
  ),
  exhibition: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="1.5" />
      <path d="m4 16 4.5-4.5 4 4 2.5-2.5L20 18" />
      <circle cx="15" cy="9" r="1.5" />
    </>
  ),
  exercise: <path d="M3 12h4l2.5-6 5 12 2.5-6h4" />,
  food: (
    <>
      <path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3" />
      <path d="M17 21V3c-2 1-3 3.5-3 6.5V13h3" />
    </>
  ),
  travel: (
    <>
      <path d="M10.5 13.5 4 11l1.5-1.5 7 1 4-4a2 2 0 0 1 3 3l-4 4 1 7L15 22l-2.5-6.5" />
      <path d="m7 17-2.5.5L6 15" />
    </>
  ),
  hobby: (
    <>
      <path d="M12 20a8 8 0 1 1 8-8c0 2-1.5 3-3 3h-2a2 2 0 0 0-1.5 3.3c.4.5.1 1.7-1.5 1.7Z" />
      <circle cx="8" cy="11" r="1" />
      <circle cx="12" cy="7.5" r="1" />
      <circle cx="16" cy="11" r="1" />
    </>
  ),
  networking: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.5a3 3 0 0 1 0 5.5M17.5 14.5A5.5 5.5 0 0 1 20.5 19" />
    </>
  ),
  etc: <path d="M12 4v4M12 16v4M4 12h4M16 12h4M6.5 6.5l2 2M15.5 15.5l2 2M6.5 17.5l2-2M15.5 8.5l2-2" />,
  people: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="1.5" />
      <path d="M9 20h6M12 16.5V20" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  won: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8 8.5 1.8 7 2.2-6 2.2 6 1.8-7M7.5 12h9" />
    </>
  ),
  chat: <path d="M4 5.5h16v10.5H9l-4 3.5V16H4V5.5Z" />,
  sparkle: <path d="M12 3.5 13.8 10.2 20.5 12 13.8 13.8 12 20.5 10.2 13.8 3.5 12 10.2 10.2 12 3.5Z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4-4" />
    </>
  ),
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 7 2 7H4s2-2 2-7Z" />
      <path d="M10 19.5a2 2 0 0 0 4 0" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v4.5M12 16h.01" />
    </>
  ),
};

export function Icon({ name, ...p }: P & { name: string }) {
  return <Svg {...p}>{paths[name] ?? paths.etc}</Svg>;
}

/** 모임 주제 아이콘 타일 */
export function CategoryBadge({ value, size = 44 }: { value: string; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-xl border border-line bg-white text-ink-2"
      style={{ width: size, height: size }}
    >
      <Icon name={value} size={Math.round(size * 0.46)} />
    </span>
  );
}
