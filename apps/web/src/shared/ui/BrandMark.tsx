import { useId } from 'react'

/**
 * The Bisetka mark (owner, 2026-12-29): a gold garden pavilion — a "besedka", where friends sit down to play — with a
 * spade between its posts. Drawn in code so it stays sharp at any size; the same drawing is the favicon and the
 * loading screen (public/favicon.svg).
 */
export function BrandMark({ className = 'size-8' }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  const gold = `url(#${id}-gold)`
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe7a1" />
          <stop offset="0.45" stopColor="#f2c14e" />
          <stop offset="1" stopColor="#b8862b" />
        </linearGradient>
        <radialGradient id={`${id}-night`} cx="0.35" cy="0.25" r="0.95">
          <stop offset="0" stopColor="#2b3a70" />
          <stop offset="1" stopColor="#0b0f1d" />
        </radialGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="17"
        fill={`url(#${id}-night)`}
        stroke={gold}
        strokeWidth="2.4"
      />
      <g fill={gold}>
        <circle cx="32" cy="10.6" r="2.6" />
        <path d="M32 12.5C35.5 19.5 43 23.6 53.2 25a1.6 1.6 0 0 1 1.3 1.6v1.2a1.7 1.7 0 0 1-1.7 1.7H11.2a1.7 1.7 0 0 1-1.7-1.7v-1.2A1.6 1.6 0 0 1 10.8 25C21 23.6 28.5 19.5 32 12.5Z" />
        <rect x="13.5" y="31.5" width="4.6" height="17" />
        <rect x="45.9" y="31.5" width="4.6" height="17" />
        <rect x="9.5" y="48.5" width="45" height="5" rx="1.8" />
      </g>
      <path
        fill="#fff6dc"
        d="M32 31.2c1.7 3.2 6.6 5.2 6.6 9.1 0 2.2-1.7 3.6-3.6 3.6-.9 0-1.6-.3-2.1-.8.2 1.6.8 2.7 1.8 3.7h-5.4c1-1 1.6-2.1 1.8-3.7-.5.5-1.2.8-2.1.8-1.9 0-3.6-1.4-3.6-3.6 0-3.9 4.9-5.9 6.6-9.1Z"
      />
    </svg>
  )
}

/** The logo: an uploaded one if the administrator set it, else the mark; then the name, and under it what it is. */
export function BrandLogo({
  name,
  tagline,
  logoUrl,
  markClassName = 'size-8',
  wordClassName = '',
}: {
  name: string | undefined
  /** A few words under the name ("Table games"). */
  tagline?: string
  logoUrl?: string | null
  markClassName?: string
  /** Classes for the name (e.g. sr-only on small phones). */
  wordClassName?: string
}) {
  return (
    <>
      {logoUrl ? (
        <img src={logoUrl} alt="" className={`shrink-0 object-contain ${markClassName}`} />
      ) : (
        <BrandMark className={markClassName} />
      )}
      {name ? (
        <span className={`min-w-0 ${wordClassName}`}>
          <span className="text-gold-gradient block truncate font-display leading-tight font-bold tracking-tight">
            {name}
          </span>
          {tagline ? (
            <span className="block truncate font-sans text-[0.65rem] leading-tight font-medium tracking-normal text-muted">
              {tagline}
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  )
}
