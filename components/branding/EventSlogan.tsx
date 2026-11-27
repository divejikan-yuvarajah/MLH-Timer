import { EVENT_CONFIG } from "@/config/event";

interface EventSloganProps {
  size?: "sm" | "md" | "lg";
}

export function EventSlogan({ size = "md" }: EventSloganProps) {
  const sizeClass =
    size === "lg"
      ? "text-[clamp(0.95rem,1.65vw,1.45rem)] gap-3 sm:gap-5"
      : size === "sm"
        ? "text-[clamp(0.7rem,1.05vw,0.9rem)] gap-2 sm:gap-3"
        : "text-[clamp(0.8rem,1.25vw,1.125rem)] gap-2.5 sm:gap-4";

  return (
    <p
      className={`font-display m-0 flex flex-wrap items-center justify-center font-bold tracking-[0.22em] uppercase ${sizeClass}`}
    >
      {EVENT_CONFIG.slogan.map((item) => (
        <span key={item.word} style={{ color: item.colorVar }}>
          {item.word}
        </span>
      ))}
    </p>
  );
}
