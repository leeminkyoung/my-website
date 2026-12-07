// Home page: expand the work list item that matches the project in view.
// Theme toggle and header hiding live in js/site-v2.js, which loads first.

// ---- Work list ----
const items = [...document.querySelectorAll('.h2-list__item')]
const shots = [...document.querySelectorAll('.h2-shot')]

const list = document.querySelector('.h2-list')

function setActive(index) {
  items.forEach((item) => {
    item.classList.toggle('is-active', item.dataset.index === String(index))
  })
  // When the list scrolls inside itself (short screens), keep the open item in view
  const active = items.find((item) => item.dataset.index === String(index))
  if (list && active && list.scrollHeight > list.clientHeight) {
    requestAnimationFrame(() => {
      // The sticky list is the offsetParent, so offsetTop is relative to it
      const top = active.offsetParent === list ? active.offsetTop : active.offsetTop - list.offsetTop
      const bottom = top + active.offsetHeight
      if (top < list.scrollTop) list.scrollTop = top
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
    })
  }
}

// Pause scroll tracking while jumping from the list to avoid flicker.
let jumping = false

// The image crossing the vertical center is the active project
const observer = new IntersectionObserver((entries) => {
  if (jumping) return
  entries.forEach((entry) => {
    if (entry.isIntersecting) setActive(entry.target.dataset.index)
  })
}, { rootMargin: '-50% 0px -50% 0px' })

shots.forEach((shot) => observer.observe(shot))

// Clicking a list title jumps to its image (no smooth scroll)
items.forEach((item) => {
  item.querySelector('.h2-list__title').addEventListener('click', () => {
    const shot = shots.find((s) => s.dataset.index === item.dataset.index)
    jumping = true
    setActive(item.dataset.index)
    shot?.scrollIntoView({ block: 'center', behavior: 'instant' })
    // Re-enable after two frames so the jump itself doesn't trigger tracking
    requestAnimationFrame(() => requestAnimationFrame(() => { jumping = false }))
  })
})
