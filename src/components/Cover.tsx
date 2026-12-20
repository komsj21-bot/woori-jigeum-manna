import { categoryOf } from "@/lib/constants";
import { Icon } from "@/components/Icons";

/** 주제별 커버: 은은한 그라데이션 + 큰 선 아이콘 */
export function Cover({
  category,
  className = "",
  iconSize = 64,
  children,
}: {
  category: string;
  className?: string;
  iconSize?: number;
  children?: React.ReactNode;
}) {
  const c = categoryOf(category);
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(140deg, ${c.from} 0%, ${c.to} 100%)`, color: c.ink }}
    >
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 80% at 0% 0%, rgba(255,255,255,.55), transparent 60%)" }} />
      <Icon name={c.value} size={iconSize * 2.2} strokeWidth={0.9} className="absolute -bottom-[18%] -right-[8%] opacity-25" />
      <Icon name={c.value} size={iconSize * 0.42} strokeWidth={1.6} className="absolute left-[12%] top-[14%] opacity-80" />
      {children}
    </div>
  );
}

export function CategoryPill({ category }: { category: string }) {
  const c = categoryOf(category);
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[11px] font-semibold" style={{ background: c.soft, color: c.ink }}>
      <Icon name={c.value} size={12} strokeWidth={2} />
      {c.label}
    </span>
  );
}
