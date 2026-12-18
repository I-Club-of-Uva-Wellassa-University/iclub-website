import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CircleCheck } from 'lucide-react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import RegistrationForm from '../features/register/RegistrationForm'

gsap.registerPlugin(useGSAP)

// The floating cap, chip, logo mark, code and bulb are the SAME 3D scene as the landing page.
// It loads after the form is already visible, so students can start typing right away.
const Hero3D = lazy(() => import('../../components/Hero3d'))

// Quick switch: set to false to remove the 3D scene (for example if the free hosting
// transfer limit gets close on a big registration day). The rest of the page stays the same.
const ENABLE_3D = true

// Same aurora colours as the landing hero
const BLOBS = [
  { pos: '-left-[12%] -top-[18%] h-[58vmax] w-[58vmax]', color: 'rgba(63,128,232,0.42)', depth: 70 },
  { pos: '-right-[14%] top-[8%] h-[52vmax] w-[52vmax]', color: 'rgba(34,170,214,0.48)', depth: 110 },
  { pos: 'left-[18%] -bottom-[28%] h-[56vmax] w-[56vmax]', color: 'rgba(137,203,219,0.8)', depth: 50 },
  { pos: 'right-[22%] -bottom-[14%] h-[34vmax] w-[34vmax]', color: 'rgba(44,52,130,0.2)', depth: 90 },
]

const GLYPHS = '!<>-_\\/[]{}=+*^?#01'

// text "decode" effect, same as the landing hero
const scramble = (el, p) => {
  const final = el.dataset.final
  if (!final) return
  const n = Math.floor(p * final.length)
  el.textContent =
    final.slice(0, n) +
    [...final.slice(n)].map((c) => (c === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('')
}

const wants3D = () => {
  if (!ENABLE_3D || typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (navigator.connection?.saveData) return false
  return true
}

const Register = () => {
  const pageRef = useRef(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false) // true while the image is prepared or the form is sending
  const [show3D] = useState(wants3D)

  useEffect(() => {
    window.scrollTo(0, 0)
    const previousTitle = document.title
    document.title = 'Register | I Club of Uva Wellassa University'
    return () => {
      document.title = previousTitle
    }
  }, [])

  // While the image is prepared or the form is sending, freeze the background animations too,
  // so a weak phone puts all its power into the real work.
  useEffect(() => {
    gsap.globalTimeline.paused(busy)
    return () => {
      gsap.globalTimeline.paused(false)
    }
  }, [busy])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const page = pageRef.current
        if (!page) return

        // slow floating light blobs
        gsap.utils.toArray('.aurora-drift').forEach((el) =>
          gsap.to(el, {
            x: gsap.utils.random(-90, 90),
            y: gsap.utils.random(-70, 70),
            scale: gsap.utils.random(0.9, 1.15),
            duration: gsap.utils.random(12, 20),
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
          }),
        )

        // blobs follow the pointer a little
        const parallax = gsap.utils.toArray('.aurora-par').map((el) => ({
          x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }),
          y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }),
          d: parseFloat(el.dataset.depth),
        }))
        const onMove = (e) => {
          const nx = e.clientX / window.innerWidth - 0.5
          const ny = e.clientY / window.innerHeight - 0.5
          parallax.forEach(({ x, y, d }) => {
            x(-nx * d)
            y(-ny * d)
          })
        }
        window.addEventListener('pointermove', onMove, { passive: true })

        // magnetic submit button (mouse devices only)
        const magnetCleanups = window.matchMedia('(hover: hover)').matches
          ? gsap.utils.toArray('.magnet').map((el) => {
              const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' })
              const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' })
              const move = (e) => {
                const r = el.getBoundingClientRect()
                mx((e.clientX - (r.left + r.width / 2)) * 0.2)
                my((e.clientY - (r.top + r.height / 2)) * 0.2)
              }
              const leave = () => {
                mx(0)
                my(0)
              }
              el.addEventListener('pointermove', move)
              el.addEventListener('pointerleave', leave)
              return () => {
                el.removeEventListener('pointermove', move)
                el.removeEventListener('pointerleave', leave)
              }
            })
          : []

        // title decode
        const decodeEls = gsap.utils.toArray('.decode')
        decodeEls.forEach((el) => scramble(el, 0))
        const startDecode = () =>
          decodeEls.forEach((el, i) => {
            const o = { p: 0 }
            gsap.to(o, {
              p: 1,
              duration: 1.2,
              delay: i * 0.2,
              ease: 'power1.in',
              onUpdate: () => scramble(el, o.p),
              onComplete: () => {
                el.textContent = el.dataset.final
              },
            })
          })

        // entrance, same style as the landing hero
        gsap
          .timeline()
          .from('.reg-bg', { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0)
          .from('.reg-3d', { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0.15)
          .from('.reg-topbar', { y: -20, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.1)
          .from('.reg-eyebrow', { y: 16, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.2)
          .from('.reg-line', { yPercent: 110, duration: 1, stagger: 0.14, ease: 'power4.out' }, 0.1)
          .call(startDecode, null, 0.01)
          .from('.reg-sub', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.5)
          .from('.reg-card', { y: 48, opacity: 0, duration: 1, ease: 'power3.out' }, 0.55)
          .from('.reg-field', { y: 18, opacity: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', clearProps: 'opacity,transform' }, 0.9)

        return () => {
          window.removeEventListener('pointermove', onMove)
          magnetCleanups.forEach((fn) => fn())
        }
      })

      return () => mm.revert()
    },
    { scope: pageRef },
  )

  const handleSuccess = () => {
    setDone(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main ref={pageRef} className="relative min-h-[100svh] w-full overflow-x-hidden bg-gradient-to-b from-[#eaeef6] to-[#98D5EE]">
      {/* fixed background: aurora + 3D scene, stays in place while the form scrolls */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="reg-bg absolute inset-0 overflow-hidden">
          {BLOBS.map((b, i) => (
            <div key={i} className={`aurora-par absolute ${b.pos}`} data-depth={b.depth}>
              <div
                className="aurora-drift h-full w-full rounded-full will-change-transform"
                style={{ background: `radial-gradient(circle at 50% 50%, ${b.color}, transparent 68%)` }}
              />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(234,238,246,0.7)_0%,transparent_65%)]" />
        {show3D && (
          <div className="reg-3d absolute inset-0">
            <Suspense fallback={null}>
              <Hero3D paused={busy} />
            </Suspense>
          </div>
        )}
      </div>

      {/* top bar */}
      <header className="reg-topbar fixed left-0 top-0 z-50 flex h-20 w-full items-center justify-between px-6 md:px-10">
        <Link
          to="/"
          aria-label="iClub home"
          className="group relative flex h-12 items-center overflow-hidden rounded-full bg-gradient-to-l from-cyan-300 to-cyan-100 px-6 shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_30px_rgba(137,203,219,0.35)]"
        >
          <img src="/Logo/ilogo.png" alt="iClub" className="relative h-auto w-[100px] object-contain transition-transform duration-300 group-hover:scale-105" />
          <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
        </Link>
        <Link
          to="/"
          className="group flex h-12 items-center gap-2 rounded-full border border-white/10 bg-night-900/85 px-5 text-[14px] text-white shadow-lg shadow-black/30 backdrop-blur-xl transition-all duration-300 hover:bg-night-800"
        >
          <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-1" />
          Back to home
        </Link>
      </header>

      {/* content */}
      <div className="relative z-20 mx-auto flex min-h-[100svh] w-full max-w-xl flex-col items-center px-5 pb-16 pt-48 text-center md:pt-32">
        <p className="reg-eyebrow mb-4 flex items-center justify-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-sky-900 sm:gap-3 sm:text-xs sm:tracking-[0.35em]">
          <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500 shadow-[0_0_10px_#38bdf8]" />
          Membership Registration
        </p>

        <h1 className="font-display text-[clamp(2.6rem,11vw,5.2rem)] font-normal uppercase leading-[0.95] tracking-tight">
          <span className="block overflow-hidden pb-1">
            <span className="reg-line block whitespace-nowrap">
              <span className="relative inline-block text-sky-950">
                <span className="invisible">Join the</span>
                <span className="decode absolute inset-0" data-final="Join the">
                  Join the
                </span>
              </span>
            </span>
          </span>
          <span className="block overflow-hidden pb-2">
            <span className="reg-line block whitespace-nowrap">
              <span className="relative inline-block">
                <span className="invisible">iClub</span>
                <span className="decode absolute inset-0 bg-gradient-to-r from-sky-700 to-sky-500 bg-clip-text text-transparent" data-final="iClub">
                  iClub
                </span>
              </span>{' '}
              <span className="relative inline-block">
                <span className="invisible">family.</span>
                <span className="decode absolute inset-0 text-transparent [-webkit-text-stroke:2px_#0A3C55]" data-final="family.">
                  family.
                </span>
              </span>
            </span>
          </span>
        </h1>

        <p className="reg-sub mt-4 max-w-md text-[15px] font-medium leading-relaxed text-night-900/80 md:text-base">
          Fill in your details and upload your payment receipt. The iClub team will check your payment and confirm your membership.
        </p>

        <div className="reg-card mt-8 w-full rounded-3xl border border-white/60 bg-white/55 p-5 text-left shadow-xl shadow-sky-900/10 backdrop-blur-xl sm:p-8">
          {done ? (
            <div className="flex flex-col items-center py-6 text-center duration-500 animate-in fade-in zoom-in-95">
              <span className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-sky-300/50 text-sky-800 ring-8 ring-sky-300/25">
                <CircleCheck size={44} />
              </span>
              <h2 className="font-display text-4xl font-normal uppercase leading-none text-sky-950">Registration received</h2>
              <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-night-900/75">
                Thank you! The iClub team will check your payment receipt. This does not mean your membership is approved yet.
              </p>
              <Link
                to="/"
                className="group mt-7 flex h-12 items-center gap-2 rounded-full bg-night-900 px-7 font-medium text-white shadow-lg shadow-night-900/20 transition-all duration-300 hover:scale-105 hover:bg-night-800"
              >
                <ArrowLeft size={18} className="transition-transform duration-300 group-hover:-translate-x-1" />
                Back to home
              </Link>
            </div>
          ) : (
            <RegistrationForm onSuccess={handleSuccess} onBusyChange={setBusy} />
          )}
        </div>
      </div>
    </main>
  )
}

export default Register
