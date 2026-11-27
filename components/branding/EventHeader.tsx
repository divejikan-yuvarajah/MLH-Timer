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

  /* Full-width broadcast bar used on Launch, Running, and Final-10s screens */
  if (layout === "broadcast-bar") {
    return (
      <div className="mx-auto flex w-full max-w-[min(96vw,116rem)] flex-wrap items-center justify-between gap-3 border-b border-[#8498B8]/25 pb-2.5">
        {/* Left: Authentic MLH & Google Gemini logos + MLH HACK DAY 2026 */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/mlh-logo-white.svg"
              alt="Major League Hacking"
              width={78}
              height={33}
              className="h-6 w-auto object-contain sm:h-7 lg:h-8"
            />
            <span aria-hidden="true" className="h-5 w-px bg-[#8498B8]/35" />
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
            className="hidden h-6 w-px bg-[#8498B8]/30 md:inline-block"
          />

          <HeadingTag className="font-display m-0 text-[clamp(1rem,1.85vw,1.8rem)] leading-none font-extrabold tracking-[0.07em] text-white">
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
            <span className="border border-[#FFDF00] bg-[#FFDF00]/15 px-2 py-0.5 text-[0.7rem] font-extrabold tracking-[0.18em] uppercase text-[#FFDF00]">
              DEMO REHEARSAL
            </span>
          )}
        </div>

        {/* Right: Status badge slot + Official SEUSL crest directly on stage */}
        <div className="flex items-center gap-3.5">
          {rightSlot}
          <div className="hidden items-center gap-2 border-l border-[#8498B8]/30 pl-3.5 sm:inline-flex">
            <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-white p-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/branding/seusl-logo.png"
                alt="South Eastern University of Sri Lanka"
                width={28}
                height={30}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="font-display text-xs font-bold tracking-[0.18em] uppercase text-[#C5D5EE]">
              SEUSL
            </span>
          </div>
        </div>
      </div>
    );
  }

  /* Centered header for Setup & Completion screens — logos sit cleanly on stage without pill clutter */
  return (
    <div className="flex flex-col items-center text-center">
      <div className="mb-3 flex flex-wrap items-center justify-center gap-4 sm:gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/branding/mlh-logo-white.svg"
          alt="Major League Hacking"
          width={86}
          height={36}
          className={
            compact
              ? "h-5.5 w-auto object-contain sm:h-6.5"
              : "h-6.5 w-auto object-contain sm:h-8"
          }
        />

        <span aria-hidden="true" className="h-5 w-px bg-[#8498B8]/35" />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/branding/gemini-logo-dark.svg"
          alt="Google Gemini"
          width={116}
          height={26}
          className={
            compact
              ? "h-5 w-auto object-contain sm:h-6"
              : "h-5.5 w-auto object-contain sm:h-7"
          }
        />

        <span aria-hidden="true" className="h-5 w-px bg-[#8498B8]/35" />

        <span className="inline-flex items-center gap-2">
          <span
            className={`flex items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ${
              compact ? "h-6.5 w-6.5" : "h-7.5 w-7.5 sm:h-8.5 sm:w-8.5"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/seusl-logo.png"
              alt="South Eastern University of Sri Lanka"
              width={30}
              height={32}
              className="h-full w-full object-contain"
            />
          </span>
          <span className="font-display text-xs font-bold tracking-[0.18em] uppercase text-[#DCE7FA]">
            SEUSL
          </span>
        </span>

        {isDemo && (
          <>
            <span aria-hidden="true" className="h-5 w-px bg-[#FFDF00]/50" />
            <span className="font-display text-xs font-extrabold tracking-[0.18em] uppercase text-[#FFDF00]">
              DEMO REHEARSAL
            </span>
          </>
        )}
      </div>

      <HeadingTag
        className={`font-display m-0 font-black tracking-[0.07em] text-white ${
          compact
            ? "text-[clamp(1.25rem,2.4vw,2.2rem)] leading-tight"
            : "text-[clamp(1.85rem,3.8vw,3.5rem)] leading-[1.04]"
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
          className={`mt-1 font-medium tracking-[0.16em] uppercase text-[#8498B8] ${
            compact
              ? "text-[clamp(0.65rem,0.9vw,0.85rem)]"
              : "text-[clamp(0.72rem,1.1vw,0.92rem)]"
          }`}
        >
          {EVENT_CONFIG.hostInstitution}
        </p>
      )}
    </div>
  );
}
