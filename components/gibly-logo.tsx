import Image from "next/image";

export function GiblyLogo({
  size = 44,
  name,
}: {
  size?: number;
  name: string;
}) {
  return (
    <span
      role="img"
      aria-label={name}
      className="inline-flex shrink-0 items-center gap-2"
    >
      <Image
        src="/gibly-wordmark.png"
        alt=""
        aria-hidden="true"
        width={Math.round(size * (398 / 115))}
        height={size}
        unoptimized
        className="shrink-0 object-contain"
      />
    </span>
  );
}
