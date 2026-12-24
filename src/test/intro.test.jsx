import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MangoBucketIntro } from '../components/MangoBucketIntro.jsx'
import { INTRO_SESSION_KEY } from '../config/siteConfig.js'

describe('MangoBucketIntro', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    vi.useFakeTimers()
    window.matchMedia = vi.fn().mockReturnValue({ matches: false })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows on first visit and dismisses immediately on Skip, recording session flag', () => {
    const onDone = vi.fn()
    render(<MangoBucketIntro onDone={onDone} />)

    expect(screen.getByTestId('mango-bucket-intro')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /skip/i }))

    expect(screen.queryByTestId('mango-bucket-intro')).not.toBeInTheDocument()
    expect(window.sessionStorage.getItem(INTRO_SESSION_KEY)).toBe('1')
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('dismisses on Escape key', () => {
    render(<MangoBucketIntro />)
    expect(screen.getByTestId('mango-bucket-intro')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('mango-bucket-intro')).not.toBeInTheDocument()
    expect(window.sessionStorage.getItem(INTRO_SESSION_KEY)).toBe('1')
  })

  it('removes overlay automatically within 3 seconds even without user interaction', () => {
    render(<MangoBucketIntro />)
    expect(screen.getByTestId('mango-bucket-intro')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(2300)
    })

    expect(screen.queryByTestId('mango-bucket-intro')).not.toBeInTheDocument()
    expect(window.sessionStorage.getItem(INTRO_SESSION_KEY)).toBe('1')
  })

  it('skips immediately when prefers-reduced-motion is enabled', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true })
    render(<MangoBucketIntro />)
    expect(screen.queryByTestId('mango-bucket-intro')).not.toBeInTheDocument()
  })

  it('does not play again after already seen in the current tab session', () => {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1')
    render(<MangoBucketIntro />)
    expect(screen.queryByTestId('mango-bucket-intro')).not.toBeInTheDocument()
  })
})
