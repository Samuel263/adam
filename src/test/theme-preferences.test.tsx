import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PrefsProvider, usePrefs } from '@/components/cascade/prefs'

function Controls() {
  const { setTheme, resolvedTheme } = usePrefs()
  return <><output>{resolvedTheme}</output><button onClick={() => setTheme('dark')}>Dark</button><button onClick={() => setTheme('light')}>Light</button><button onClick={() => setTheme('system')}>System</button></>
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  document.documentElement.removeAttribute('data-theme')
  vi.unstubAllGlobals()
})

it('keeps the app theme and shared window theme synchronized for light, dark and system modes', async () => {
  localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  render(<PrefsProvider><Controls /></PrefsProvider>)
  await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
  expect(document.documentElement).not.toHaveAttribute('data-theme')
  fireEvent.click(screen.getByRole('button', { name: 'Light' }))
  expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  expect(document.documentElement).not.toHaveClass('dark')
  fireEvent.click(screen.getByRole('button', { name: 'Dark' }))
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  expect(document.documentElement).toHaveClass('dark')
  fireEvent.click(screen.getByRole('button', { name: 'System' }))
  expect(document.documentElement).not.toHaveAttribute('data-theme')
  expect(document.documentElement).toHaveClass('dark')
})
