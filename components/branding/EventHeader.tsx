import { EVENT_CONFIG } from "@/config/event";

interface EventHeaderProps {
  compact?: boolean;
  layout?: "centered" | "broadcast-bar";
  isDemo?: boolean;
  showInstitution?: boolean;
  headingLevel?: "h1" | "p";
  rightSlot?: React.ReactNode;
}

export function EventHeader({
  compact = false,
  layout = "centered",
  isDemo = false,
  showInstitution = true,
  headingLevel = "h1",
  rightSlot,
}: EventHeaderProps) {
  const HeadingTag = headingLevel;

  /* Full-width broadcast top bar used during active Running view to maximize central timer area */
  if (layout === "broadcast-bar") {
    return (
      <div className="mx-auto flex w-full max-w-[min(94vw,104rem)] flex-wrap items-center justify-between gap-3 border-b border-[#00C9EF]/18 pb-2.5">
        {/* Left: Official MLH × Google Gemini lockup + MLH HACK DAY 2026 */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/mlh-logo-white.svg"
              alt="Major League Hacking"
              width={78}
              height={33}
              className="h-6 w-auto object-contain sm:h-7 lg:h-8"
            />
            <span
              aria-hidden="true"
              className="h-5 w-px bg-white/20"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/gemini-logo-dark.svg"
              alt="Google Gemini"
              width={106}
              height={24}
              className="h-5 w-auto object-contain sm:h-6 lg:h-7"
            />
          </div>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-[#00C9EF]/30 md:inline-block"
          />

          <HeadingTag className="font-display m-0 text-[clamp(1.05rem,1.95vw,1.9rem)] leading-none font-extrabold tracking-[0.07em] text-white">
            <span>{EVENT_CONFIG.eventName} </span>
            <span
              className="inline-flex tracking-[0.02em]"
              aria-label={EVENT_CONFIG.eventYear}
            >
              {EVENT_CONFIG.yearDigits.map((d, idx) => (
                <span key={idx} style={{ color: d.colorVar }}>
                  {d.char}
                </span>
              ))}
            </span>
          </HeadingTag>

          {isDemo && (
            <span className="inline-flex items-center rounded border border-[#FFDF00]/80 bg-[#FFDF00]/15 px-2.5 py-0.5 text-[0.7rem] font-extrabold tracking-[0.18em] uppercase text-[#FFDF00]">
              DEMO REHEARSAL
            </span>
          )}
        </div>

        {/* Right: Status badge slot + Official SEUSL crest */}
        <div className="flex items-center gap-3">
          {rightSlot}
          <div className="hidden items-center gap-2 rounded-full border border-white/14 bg-[#06164A]/70 py-1 pr-3 pl-1.5 sm:inline-flex">
            <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/branding/seusl-logo.png"
                alt="South Eastern University of Sri Lanka"
                width={26}
                height={28}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="font-display text-[0.7rem] font-bold tracking-[0.16em] uppercase text-[#C5D5EE]">
              SEUSL
            </span>
          </div>
        </div>
      </div>
    );
  }

  /* Centered hero branding for Setup, Launch, and Completion screens */
  return (
    <div className="flex flex-col items-center text-center">
      {/* Authentic Official Brand Partner Strip: MLH | Google Gemini | SEUSL */}
      <div className="mb-2.5 flex flex-wrap items-center justify-center gap-3 rounded-full border border-white/12 bg-[#05123A]/75 px-4 py-1.5 shadow-md sm:gap-4 sm:px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/branding/mlh-logo-white.svg"
          alt="Major League Hacking"
          width={86}
          height={36}
          className={
            compact
              ? "h-5 w-auto object-contain sm:h-6"
              : "h-6 w-auto object-contain sm:h-7 lg:h-8"
          }
        />

        <span aria-hidden="true" className="h-5 w-px bg-white/20" />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/branding/gemini-logo-dark.svg"
          alt="Google Gemini"
          width={116}
          height={26}
          className={
            compact
              ? "h-4.5 w-auto object-contain sm:h-5.5"
              : "h-5 w-auto object-contain sm:h-6 lg:h-7"
          }
        />

        <span aria-hidden="true" className="h-5 w-px bg-white/20" />

        <span className="inline-flex items-center gap-2">
          <span
            className={`flex items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm ${
              compact ? "h-6 w-6" : "h-7 w-7 sm:h-8 sm:w-8"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/seusl-logo.png"
              alt="South Eastern University of Sri Lanka"
              width={28}
              height={31}
              className="h-full w-full object-contain"
            />
          </span>
          <span className="font-display text-[0.7rem] font-bold tracking-[0.16em] uppercase text-[#DCE7FA] sm:text-xs">
            SEUSL
          </span>
        </span>

        {isDemo && (
          <>
            <span aria-hidden="true" className="h-5 w-px bg-[#FFDF00]/40" />
            <span className="font-display text-[0.7rem] font-extrabold tracking-[0.18em] uppercase text-[#FFDF00]">
              DEMO REHEARSAL
            </span>
          </>
        )}
      </div>

      {/* Primary event lockup: MLH HACK DAY 2026 with poster-accurate 2-0-2-6 colors */}
      <HeadingTag
        className={`font-display m-0 font-black tracking-[0.07em] text-white ${
          compact
            ? "text-[clamp(1.25rem,2.4vw,2.25rem)] leading-tight"
            : "text-[clamp(1.85rem,4vw,3.75rem)] leading-[1.04]"
        }`}
      >
        <span>{EVENT_CONFIG.eventName} </span>
        <span
          className="inline-flex tracking-[0.02em]"
          aria-label={EVENT_CONFIG.eventYear}
        >
          {EVENT_CONFIG.yearDigits.map((d, idx) => (
            <span key={idx} style={{ color: d.colorVar }}>
              {d.char}
            </span>
          ))}
        </span>
      </HeadingTag>

      {showInstitution && (
        <p
          className={`mt-1 font-medium tracking-[0.15em] uppercase text-[#95AACE] ${
            compact
              ? "text-[clamp(0.65rem,0.9vw,0.85rem)]"
              : "text-[clamp(0.72rem,1.15vw,0.95rem)]"
          }`}
        >
          {EVENT_CONFIG.hostInstitution}
        </p>
      )}
    </div>
  );
}
