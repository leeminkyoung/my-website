// Shared site script: light/dark theme toggle and mobile/tablet header hiding.
// The initial theme is applied before first paint by an inline script in each page's <head>.
;(function () {
  // ---- Theme toggle ----
  const root = document.documentElement
  const toggle = document.querySelector('.h2-theme')

  function syncToggleLabel() {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
    toggle.setAttribute('aria-label', `Switch to ${next} mode`)
  }

  toggle.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem('theme', root.dataset.theme) } catch {}
    syncToggleLabel()
  })

  syncToggleLabel()

  // ---- Mobile/tablet nav hide/show ----
  // Hide on scroll down, show on scroll up. Uses the same media query as the CSS.
  const header = document.querySelector('.h2-header')
  const navQuery = window.matchMedia('(max-width: 1100px), (hover: none) and (pointer: coarse)')
  let lastY = window.scrollY

  window.addEventListener('scroll', () => {
    const y = window.scrollY
    if (!navQuery.matches) {
      header.classList.remove('is-hidden')
    } else if (y <= header.offsetHeight) {
      header.classList.remove('is-hidden')          // Always visible near the top
    } else if (Math.abs(y - lastY) > 6) {          // Ignore small jitter
      header.classList.toggle('is-hidden', y > lastY)
    }
    if (Math.abs(y - lastY) > 6 || y <= header.offsetHeight) lastY = y
  }, { passive: true })

  // Reveal when the menu receives keyboard focus
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'))
})()
