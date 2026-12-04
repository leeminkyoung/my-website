// 홈 시안 v2 전용: 스크롤 중인 작업에 맞춰 왼쪽 목록 펼치기
// 테마 토글과 헤더 숨김은 js/site-v2.js(공통)에 있다. 이 파일보다 먼저 불러온다.

// ---- 작업 목록 ----
const items = [...document.querySelectorAll('.h2-list__item')]
const shots = [...document.querySelectorAll('.h2-shot')]

function setActive(index) {
  items.forEach((item) => {
    item.classList.toggle('is-active', item.dataset.index === String(index))
  })
}

// 목록을 눌러 이동하는 동안에는 스크롤 감지를 잠깐 끈다.
// 안 그러면 지나가는 이미지마다 목록이 펼쳐졌다 접히며 깜빡인다.
let jumping = false

// 화면 세로 중앙을 지나는 이미지를 현재 작업으로 본다
const observer = new IntersectionObserver((entries) => {
  if (jumping) return
  entries.forEach((entry) => {
    if (entry.isIntersecting) setActive(entry.target.dataset.index)
  })
}, { rootMargin: '-50% 0px -50% 0px' })

shots.forEach((shot) => observer.observe(shot))

// 목록 제목을 누르면 해당 이미지로 바로 이동한다 (부드러운 스크롤 없이)
items.forEach((item) => {
  item.querySelector('.h2-list__title').addEventListener('click', () => {
    const shot = shots.find((s) => s.dataset.index === item.dataset.index)
    jumping = true
    setActive(item.dataset.index)
    shot?.scrollIntoView({ block: 'center', behavior: 'instant' })
    // 이동 직후 감지가 한 번 더 돌 수 있으니 두 프레임 뒤에 다시 켠다
    requestAnimationFrame(() => requestAnimationFrame(() => { jumping = false }))
  })
})
