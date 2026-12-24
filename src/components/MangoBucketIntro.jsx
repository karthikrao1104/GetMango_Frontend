import { useCallback, useEffect, useRef, useState } from 'react'
import { INTRO_SESSION_KEY, STORE_NAME } from '../config/siteConfig.js'

function shouldPlayIntro() {
  try {
    if (typeof window === 'undefined') return false
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false
    }
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1'
  } catch {
    return false
  }
}

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1')
  } catch {
    // ignore storage restrictions
  }
}

export function MangoBucketIntro({ onDone }) {
  const [phase, setPhase] = useState(() => (shouldPlayIntro() ? 'drop' : 'done'))
  const skipBtnRef = useRef(null)
  const finishedRef = useRef(false)
  const timersRef = useRef([])

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    clearTimers()
    markIntroSeen()
    setPhase('done')
    try {
      document.body.style.overflow = ''
    } catch {
      // ignore
    }
    if (typeof onDone === 'function') onDone()
  }, [onDone])

  useEffect(() => {
    if (phase === 'done') return undefined

    finishedRef.current = false
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        finishIntro()
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    // Focus Skip gently for keyboard users without stealing focus after unmount
    const focusTimer = window.setTimeout(() => {
      if (!finishedRef.current && skipBtnRef.current) {
        skipBtnRef.current.focus({ preventScroll: true })
      }
    }, 50)

    // 1.45s: begin expanding soft oval aperture from inside the bucket rim
    const revealTimer = window.setTimeout(() => {
      if (!finishedRef.current) setPhase('reveal')
    }, 1450)

    // 2.2s: cleanly remove overlay
    const endTimer = window.setTimeout(() => {
      finishIntro()
    }, 2200)

    // Hard safety cap (< 3s) even if animation or rendering stalls
    const safetyTimer = window.setTimeout(() => {
      finishIntro()
    }, 2850)

    timersRef.current = [focusTimer, revealTimer, endTimer, safetyTimer]

    return () => {
      clearTimers()
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow || ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (phase === 'done') return null

  return (
    <div
      className={`gm-intro-overlay ${phase === 'reveal' ? 'gm-intro-reveal' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Welcome to ${STORE_NAME}`}
      data-testid="mango-bucket-intro"
    >
      {/* Cream backdrop with an expanding soft oval mask revealing the real homepage underneath */}
      <svg
        className="gm-intro-mask-backdrop"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="gm-hole-soft" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="black" />
            <stop offset="76%" stopColor="black" />
            <stop offset="100%" stopColor="white" />
          </radialGradient>
          <mask id="gm-intro-aperture-mask">
            <rect width="1000" height="1000" fill="white" />
            <ellipse
              className="gm-intro-hole-ellipse"
              cx="500"
              cy="480"
              rx={phase === 'reveal' ? 110 : 0}
              ry={phase === 'reveal' ? 76 : 0}
              fill="url(#gm-hole-soft)"
            />
          </mask>
        </defs>
        <rect
          width="1000"
          height="1000"
          fill="#FFF9ED"
          mask="url(#gm-intro-aperture-mask)"
        />
      </svg>

      {/* Subtle orchard leaves at top corners */}
      <svg className="gm-intro-leaf-tl" viewBox="0 0 180 120" aria-hidden="true">
        <path d="M-10 10 C45 -5, 115 18, 155 72 C100 84, 34 64, -10 10Z" fill="#164B35" opacity="0.9" />
        <path d="M-10 10 Q75 30 155 72" stroke="#2F7A54" strokeWidth="2.5" fill="none" />
        <path d="M12 -10 C68 -10, 126 6, 168 38 C118 52, 58 38, 12 -10Z" fill="#2A6E4A" opacity="0.72" />
      </svg>
      <svg className="gm-intro-leaf-tr" viewBox="0 0 180 120" aria-hidden="true">
        <path d="M-10 10 C45 -5, 115 18, 155 72 C100 84, 34 64, -10 10Z" fill="#164B35" opacity="0.9" />
        <path d="M-10 10 Q75 30 155 72" stroke="#2F7A54" strokeWidth="2.5" fill="none" />
        <path d="M12 -10 C68 -10, 126 6, 168 38 C118 52, 58 38, 12 -10Z" fill="#2A6E4A" opacity="0.72" />
      </svg>

      <button
        ref={skipBtnRef}
        type="button"
        className="gm-intro-skip"
        onClick={finishIntro}
      >
        Skip
      </button>

      {/* Center layered wooden orchard bucket + clipped golden mangoes */}
      <div className="gm-intro-stage" aria-hidden="true">
        <svg viewBox="0 0 420 420" width="100%" height="auto">
          <defs>
            <linearGradient id="gm-wood-main" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#8C542D" />
              <stop offset="28%" stopColor="#B87643" />
              <stop offset="68%" stopColor="#A66537" />
              <stop offset="100%" stopColor="#774422" />
            </linearGradient>
            <linearGradient id="gm-wood-rim" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#C88750" />
              <stop offset="100%" stopColor="#7D4825" />
            </linearGradient>
            <linearGradient id="gm-mango-gold" x1="0.2" y1="0.1" x2="0.85" y2="0.95">
              <stop offset="0%" stopColor="#FFD257" />
              <stop offset="55%" stopColor="#FFBB29" />
              <stop offset="100%" stopColor="#EE762B" />
            </linearGradient>
            <linearGradient id="gm-mango-warm" x1="0.15" y1="0.1" x2="0.9" y2="0.9">
              <stop offset="0%" stopColor="#FFDC6C" />
              <stop offset="60%" stopColor="#F8A925" />
              <stop offset="100%" stopColor="#DE6522" />
            </linearGradient>
            {/* Clip region hides lower portions of dropped mangoes inside the bucket rim */}
            <clipPath id="gm-bucket-interior-clip">
              <path d="M98 10 L322 10 L322 214 Q210 248 98 214 Z" />
            </clipPath>
          </defs>

          {/* Ground contact shadow */}
          <ellipse cx="210" cy="368" rx="112" ry="18" fill="#164B35" opacity="0.14" />

          {/* Bucket + handle animated slightly on mango impact */}
          <g className="gm-intro-bucket-group">
            {/* Curved iron handle (behind rim side) */}
            <g className="gm-intro-handle-group">
              <path
                d="M100 202 C92 128, 328 128, 320 202"
                fill="none"
                stroke="#3C463E"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <rect x="184" y="128" width="52" height="14" rx="7" fill="#7D4825" />
            </g>

            {/* Back rim and dark bucket interior */}
            <ellipse cx="210" cy="198" rx="110" ry="30" fill="#5D351A" />
            <ellipse cx="210" cy="198" rx="100" ry="23" fill="#3B2110" />

            {/* Clipped fruit drop layer */}
            <g clipPath="url(#gm-bucket-interior-clip)">
              {/* Mango 1 (back left) */}
              <g className="gm-mango-drop gm-mango-1">
                <path
                  d="M140 162 c-20 2 -32 22 -27 42 c5 20 26 29 44 21 c19 -8 28 -30 19 -48 c-7 -13 -20 -17 -36 -15 z"
                  fill="url(#gm-mango-warm)"
                />
                <path d="M133 176 c6 -6 15 -7 22 -3" stroke="#FFF4C4" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" fill="none" />
                <path d="M144 162 c-2 -9 4 -15 9 -17" stroke="#164B35" strokeWidth="3" strokeLinecap="round" fill="none" />
              </g>

              {/* Mango 2 (back right) */}
              <g className="gm-mango-drop gm-mango-2">
                <path
                  d="M276 158 c-18 -2 -34 10 -37 29 c-3 20 9 36 28 38 c21 3 39 -12 40 -33 c1 -20 -11 -32 -31 -34 z"
                  fill="url(#gm-mango-gold)"
                />
                <path d="M266 172 c7 -5 16 -5 22 0" stroke="#FFF4C4" strokeWidth="3.2" strokeLinecap="round" opacity="0.72" fill="none" />
                <path d="M276 158 c3 -9 10 -14 16 -15" stroke="#164B35" strokeWidth="3" strokeLinecap="round" fill="none" />
              </g>

              {/* Mango 3 (center front depth) */}
              <g className="gm-mango-drop gm-mango-3">
                <path
                  d="M208 148 c-22 1 -38 20 -36 42 c2 22 18 38 40 37 c23 -1 40 -19 38 -42 c-2 -23 -19 -38 -42 -37 z"
                  fill="url(#gm-mango-gold)"
                />
                <path d="M196 164 c8 -6 19 -6 27 -1" stroke="#FFF6CC" strokeWidth="3.6" strokeLinecap="round" opacity="0.78" fill="none" />
                <path d="M208 148 c6 -10 18 -13 24 -9 c-3 8 -10 13 -18 12" fill="#2B6E47" />
              </g>

              {/* Mango 4 (front cozy tuck) */}
              <g className="gm-mango-drop gm-mango-4">
                <path
                  d="M174 176 c-19 1 -31 18 -29 36 c2 18 18 28 36 25 c20 -3 32 -18 30 -36 c-2 -18 -17 -26 -37 -25 z"
                  fill="url(#gm-mango-warm)"
                />
                <path d="M167 188 c6 -5 14 -5 20 -2" stroke="#FFF4C4" strokeWidth="2.8" strokeLinecap="round" opacity="0.68" fill="none" />
              </g>
            </g>

            {/* Front bucket body slats (hides lower portions of mangoes) */}
            <path
              d="M100 198 Q210 232 320 198 L294 352 Q210 376 126 352 Z"
              fill="url(#gm-wood-main)"
            />
            {/* Slat seams */}
            <path d="M140 212 L152 356" stroke="#6E3E1E" strokeWidth="2" opacity="0.55" />
            <path d="M180 220 L185 362" stroke="#6E3E1E" strokeWidth="2" opacity="0.55" />
            <path d="M222 220 L218 363" stroke="#6E3E1E" strokeWidth="2" opacity="0.55" />
            <path d="M264 214 L254 358" stroke="#6E3E1E" strokeWidth="2" opacity="0.55" />
            {/* Wooden hoop bands */}
            <path d="M108 242 Q210 272 312 242 L310 256 Q210 286 110 256 Z" fill="#37423B" />
            <path d="M120 318 Q210 342 300 318 L298 331 Q210 355 122 331 Z" fill="#37423B" />
            {/* Front curved lip */}
            <path
              d="M96 196 Q210 232 324 196 L321 212 Q210 248 99 212 Z"
              fill="url(#gm-wood-rim)"
            />
            {/* Handle rivets */}
            <circle cx="104" cy="204" r="4.5" fill="#2A322C" />
            <circle cx="316" cy="204" r="4.5" fill="#2A322C" />

            {/* Small cream farm label on bucket front */}
            <rect x="160" y="272" width="100" height="40" rx="8" fill="#FFF9ED" stroke="#DFD3BC" strokeWidth="1.5" />
            <circle cx="174" cy="292" r="5" fill="#FFBB29" />
            <path d="M174 287 c3 -4 7 -4 8 -2 c-1 3 -4 5 -8 4" fill="#164B35" />
            <text
              x="217"
              y="296"
              textAnchor="middle"
              fill="#164B35"
              fontFamily="Georgia, serif"
              fontSize="12.5"
              fontWeight="700"
            >
              {STORE_NAME}
            </text>
          </g>
        </svg>
      </div>
    </div>
  )
}
