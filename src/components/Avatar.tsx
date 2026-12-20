export function Avatar({ src, name, size = 36 }: { src: string | null | undefined; name: string; size?: number }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src.replace(/^http:\/\//, "https://")} alt={name} width={size} height={size} className="shrink-0 rounded-full bg-fill object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-fill font-semibold text-ink-3"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {name.slice(0, 1)}
    </span>
  );
}
