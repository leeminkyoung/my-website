// v2 디자인 공통: 라이트/다크 테마 토글, 모바일·태블릿 헤더 숨김
// home-v2.html, explorations-v2.html, 케이스 스터디 상세(private-src/*), 로그인 화면(tools/staticrypt-template.html)이 함께 쓴다.
// 첫 페인트 전 테마 적용은 각 페이지 <head>의 인라인 스크립트가 맡는다.
;(function () {
  // ---- 테마 토글 ----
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

  // ---- 모바일·태블릿 Nav 숨김/표시 ----
  // 아래로 스크롤하면 숨기고, 위로 올리면 다시 보여준다. CSS의 같은 미디어 조건에서만 동작한다.
  const header = document.querySelector('.h2-header')
  const navQuery = window.matchMedia('(max-width: 1100px), (hover: none) and (pointer: coarse)')
  let lastY = window.scrollY

  window.addEventListener('scroll', () => {
    const y = window.scrollY
    if (!navQuery.matches) {
      header.classList.remove('is-hidden')
    } else if (y <= header.offsetHeight) {
      header.classList.remove('is-hidden')          // 맨 위 근처에서는 항상 보인다
    } else if (Math.abs(y - lastY) > 6) {          // 작은 흔들림은 무시
      header.classList.toggle('is-hidden', y > lastY)
    }
    if (Math.abs(y - lastY) > 6 || y <= header.offsetHeight) lastY = y
  }, { passive: true })

  // 키보드로 메뉴에 들어가면 숨어 있어도 다시 보여준다
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'))
})()
