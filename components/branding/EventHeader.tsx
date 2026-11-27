import { EVENT_CONFIG } from "@/config/event";

interface EventHeaderProps {
  compact?: boolean;
  isDemo?: boolean;
  showInstitution?: boolean;
  headingLevel?: "h1" | "p";
}

export function EventHeader({
  compact = false,
  isDemo = false,
  showInstitution = true,
  headingLevel = "h1",
}: EventHeaderProps) {
  const HeadingTag = headingLevel;

  return (
    <div className="flex flex-col items-center text-center">
      {/* Clean text-only partner branding fallback (Section 3.2: no fabricated official logos) */}
      <div className="mb-1.5 flex flex-wrap items-center justify-center gap-2 text-[0.7rem] font-semibold tracking-[0.22em] uppercase text-[#8498B8] sm:text-xs">
        <span className="inline-flex items-center gap-1.5 rounded border border-[#00C9EF]/25 bg-[#06164A]/70 px-2.5 py-0.5 text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF1035]" aria-hidden="true" />
          MLH
        </span>
        <span aria-hidden="true" className="text-[#00C9EF]/60">
          ×
        </span>
        <span className="inline-flex items-center gap-1.5 rounded border border-[#0066FF]/35 bg-[#06164A]/70 px-2.5 py-0.5 text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00C9EF]" aria-hidden="true" />
          GEMINI
        </span>
        {isDemo && (
          <span className="inline-flex items-center gap-1.5 rounded border border-[#FFDF00]/70 bg-[#FFDF00]/15 px-2.5 py-0.5 font-bold tracking-[0.18em] text-[#FFDF00]">
            DEMO REHEARSAL
          </span>
        )}
      </div>

      {/* Primary event lockup: MLH HACK DAY 2026 with poster-accurate 2-0-2-6 colors */}
      <HeadingTag
        className={`font-display m-0 font-extrabold tracking-[0.07em] text-white ${
          compact
            ? "text-[clamp(1.25rem,2.4vw,2.25rem)] leading-tight"
            : "text-[clamp(1.75rem,3.8vw,3.4rem)] leading-[1.08]"
        }`}
      >
        <span>{EVENT_CONFIG.eventName} </span>
        <span className="inline-flex tracking-[0.02em]" aria-label={EVENT_CONFIG.eventYear}>
          {EVENT_CONFIG.yearDigits.map((d, idx) => (
            <span key={idx} style={{ color: d.colorVar }}>
              {d.char}
            </span>
          ))}
        </span>
      </HeadingTag>

      {showInstitution && (
        <p
          className={`mt-1 font-medium tracking-[0.12em] uppercase text-[#8498B8] ${
            compact
              ? "text-[clamp(0.65rem,0.95vw,0.85rem)]"
              : "text-[clamp(0.72rem,1.15vw,0.95rem)]"
          }`}
        >
          {EVENT_CONFIG.hostInstitution}
        </p>
      )}
    </div>
  );
}
