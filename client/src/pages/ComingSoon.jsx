import React, { useEffect } from 'react'

const MARK_PATH =
  'M453.4 460.2 L349.9 460 L324.6 492.6 L323.3 460.5 L285.1 498.4 L347.9 499.4 L293.1 575.4 L369.6 575.6 L392.8 543.5 L360.5 542.9 L391.2 499.1 L425.6 498.6 Z'

const ComingSoon = ({ live = false, connected = true, onLaunched }) => {
  // after the "We’re live" moment, hand over to the real site
  useEffect(() => {
    if (!live) return undefined
    const t = setTimeout(() => onLaunched?.(), 1900)
    return () => clearTimeout(t)
  }, [live, onLaunched])

  return (
    <main className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden bg-sky-950 px-6 text-center text-white">
      {/* soft light in the corners */}
      <div
        className="pointer-events-none absolute -left-40 -top-40 h-[60vmax] w-[60vmax] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(28,130,237,0.28), transparent 65%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-40 h-[55vmax] w-[55vmax] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(34,170,214,0.22), transparent 65%)' }}
      />

      {/* top row */}
      <header className="absolute inset-x-0 top-0 flex items-center justify-between px-6 pt-8 text-xs font-medium uppercase md:px-10">
        <span className="tracking-[0.5em] text-aqua-400">iClub</span>
        <span className="flex items-center gap-2 tracking-[0.3em] text-night-400">
          <span className="relative flex h-2 w-2">
            {connected && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          </span>
          {connected ? 'Connected' : 'Connecting…'}
        </span>
      </header>

      {/* the mark, with rings that keep expanding while we wait */}
      <div className="relative flex h-56 w-56 items-center justify-center md:h-72 md:w-72" aria-hidden="true">
        <span className="absolute h-40 w-40 animate-pulse rounded-full bg-[#1C82ED]/30 blur-3xl" />

        {!live &&
          [0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute inset-0 animate-ping rounded-full border border-aqua-400/40"
              style={{ animationDuration: '3s', animationDelay: `${i * 1}s` }}
            />
          ))}

        {live &&
          [0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute inset-0 animate-ping rounded-full border-2 border-aqua-400"
              style={{ animationDuration: '1.4s', animationDelay: `${i * 0.18}s`, animationIterationCount: 1, animationFillMode: 'forwards' }}
            />
          ))}

        <svg
          viewBox="281 456 177 124"
          className="relative w-40 md:w-52"
          style={{ filter: 'drop-shadow(0 0 28px rgba(28,130,237,0.65))' }}
        >
          <path d={MARK_PATH} fill="#1C82ED" stroke="#5FD4F0" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      </div>

      {/* the message (read out by screen readers when it changes) */}
      <div aria-live="polite">
        <h1 className="mt-10 text-[clamp(2.6rem,9vw,6rem)] font-extrabold leading-[1.02] tracking-tight">
          {live ? (
            <>
              We’re <span className="text-aqua-400">live.</span>
            </>
          ) : (
            <>
              Launching <span className="text-aqua-400">soon.</span>
            </>
          )}
        </h1>

        <p className="mx-auto mt-5 max-w-md text-night-400">
          {live
            ? 'Opening the site…'
            : 'Keep this page open. The site will appear here on its own, the moment we launch.'}
        </p>

        {!live && (
          <div className="mt-8 flex items-center justify-center gap-2" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-2 w-2 animate-bounce rounded-full bg-aqua-400"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        )}
      </div>

      <p className="absolute inset-x-0 bottom-8 px-6 text-xs uppercase tracking-[0.3em] text-night-400/70">
        Bridging generations, empowering innovation
      </p>
    </main>
  )
}

export default ComingSoon