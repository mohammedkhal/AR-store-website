type LogoMarkProps = { className?: string };

/** The mark: an AR scan frame (four corners) around a simple sofa line. */
export function LogoMark({ className = 'h-9 w-9' }: LogoMarkProps) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="11" className="fill-primary" />
      <g
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary-on"
      >
        <path d="M9 15V10.5A1.5 1.5 0 0 1 10.5 9H15M25 9h4.5A1.5 1.5 0 0 1 31 10.5V15M31 25v4.5a1.5 1.5 0 0 1-1.5 1.5H25M15 31h-4.5A1.5 1.5 0 0 1 9 29.5V25" />
      </g>
      <g
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-action"
      >
        <path d="M14 24v-4.2a1.8 1.8 0 0 1 1.8-1.8h8.4a1.8 1.8 0 0 1 1.8 1.8V24" />
        <path d="M12.5 24h15v2.5h-15z" />
      </g>
    </svg>
  );
}

export function Logo({ name, latinName }: { name: string; latinName: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-bold text-primary">{name}</span>
        {name !== latinName && (
          <span
            lang="en"
            dir="ltr"
            className="mt-0.5 text-[11px] font-medium tracking-wide text-ink-muted"
          >
            {latinName}
          </span>
        )}
      </span>
    </span>
  );
}
