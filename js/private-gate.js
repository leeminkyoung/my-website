// 비공개 케이스 스터디 비밀번호 팝업 (home-v2.html, index.html 공통)
//
// 비공개 페이지 링크를 누르면 이동하기 전에 홈 위에 비밀번호 팝업을 띄운다.
// - 비밀번호 확인: 대상 페이지(StatiCrypt 암호화본)를 fetch해서 staticryptConfig(암호문, salt)를 꺼내고,
//   StatiCrypt와 같은 cryptoEngine(js/vendor)으로 해시 → HMAC 확인 → 복호화한다. 비밀번호·해시는 코드에 없다.
// - 성공: 상세 페이지를 `#staticrypt_pwd=<해시>`(+ Remember me면 `&remember_me`)로 연다.
//   상세 페이지 템플릿(tools/staticrypt-template.html)이 자동 복호화하고 주소창에서 해시를 지운다.
//   Remember me는 StatiCrypt 자신이 localStorage(staticrypt_passphrase / staticrypt_expiration, 30일)에 저장한다.
// - 이미 기억된 상태면 팝업 없이 그냥 이동한다(상세 페이지가 저장된 값으로 바로 연다).
// - fetch·Web Crypto가 없거나 오류가 나면 원래 링크로 이동한다. 그러면 상세 페이지의 StatiCrypt 로그인이 뜬다.
// 클라이언트 측 암호화라 비밀번호를 아는 사람만 읽을 수 있지만, 이미지(images/)는 암호화되지 않는다.

import cryptoEngine from './vendor/staticrypt-crypto-engine.js'

// 비공개 페이지 목록: 여기 한 곳에서 관리한다 (private-src/의 파일 이름과 같다)
const PRIVATE_PAGES = [
  'ads-agent-threads.html',
  'ads-agent-explore-panel.html',
  'a3c-threads.html',
  'brand-refresh.html',
  'aaa.html',
]

// tools/staticrypt-template.html의 templateConfig와 같은 키
const REMEMBER_PASSPHRASE_KEY = 'staticrypt_passphrase'
const REMEMBER_EXPIRATION_KEY = 'staticrypt_expiration'

const COPY = {
  title: 'This work is password protected',
  desc: 'To respect confidentiality, access to this page is restricted. Please enter the password to view this work. Get in touch if you\'d like more information.',
  placeholder: 'Enter password here',
  remember: 'Remember me',
  error: 'Incorrect password. Try again.',
  checking: 'Checking password',
}

const supported =
  location.protocol !== 'file:' &&
  typeof fetch === 'function' &&
  !!(window.crypto && window.crypto.subtle) &&
  typeof TextEncoder === 'function'

// ---- 대상 페이지 판별 ----
function privateTarget(link) {
  let url
  try { url = new URL(link.href, location.href) } catch { return null }
  if (url.origin !== location.origin) return null
  const file = url.pathname.split('/').pop()
  return PRIVATE_PAGES.includes(file) ? url : null
}

function isRemembered() {
  try {
    if (!localStorage.getItem(REMEMBER_PASSPHRASE_KEY)) return false
    const expiration = localStorage.getItem(REMEMBER_EXPIRATION_KEY)
    // StatiCrypt와 같은 판정: 만료 시각이 있고 지났으면 만료
    return !(expiration && Date.now() > parseInt(expiration, 10))
  } catch {
    return false
  }
}

// ---- StatiCrypt 설정 읽기 / 확인 ----
const configCache = new Map()

function loadConfig(url) {
  const key = url.pathname
  if (!configCache.has(key)) {
    const promise = fetch(url.pathname, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.text()
      })
      .then((html) => {
        const match = html.match(/staticryptConfig\s*=\s*(\{[^;]*\})\s*;/)
        if (!match) throw new Error('staticryptConfig not found')
        const config = JSON.parse(match[1])
        const encrypted = config.staticryptEncryptedMsgUniqueVariableName
        const salt = config.staticryptSaltUniqueVariableName
        if (typeof encrypted !== 'string' || typeof salt !== 'string') throw new Error('invalid config')
        return { encrypted, salt }
      })
    promise.catch(() => configCache.delete(key)) // 실패하면 다음에 다시 시도
    configCache.set(key, promise)
  }
  return configCache.get(key)
}

// StatiCrypt codec.decode와 같은 순서: 앞 64자 = HMAC, 나머지 = IV + 암호문.
// 옛 해시 호환용 재시도는 하지 않는다(이 사이트는 처음부터 3.x 해시라 필요 없고, 틀릴 때 3배 느려진다).
async function verify(password, { encrypted, salt }) {
  const hashedPassword = await cryptoEngine.hashPassword(password, salt)
  const hmac = encrypted.substring(0, 64)
  const message = encrypted.substring(64)
  if ((await cryptoEngine.signMessage(hashedPassword, message)) !== hmac) return null
  await cryptoEngine.decrypt(message, hashedPassword) // 복호화가 실제로 되는지까지 확인
  return hashedPassword
}

function go(url, hashedPassword, remember) {
  const next = new URL(url.href)
  if (hashedPassword) next.hash = `staticrypt_pwd=${hashedPassword}${remember ? '&remember_me' : ''}`
  location.href = next.href
}

// ---- 팝업 ----
let dialog = null
let state = null // { url, trigger, token }

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') node.textContent = v
    else if (k === 'html') node.innerHTML = v
    else node.setAttribute(k, v)
  }
  children.forEach((c) => node.append(c))
  return node
}

const ICON_ARROW = '<svg width="20" height="14" viewBox="0 0 20 14" fill="none" aria-hidden="true"><path d="M0 7H17M10 1L17 7L10 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICON_CLOSE = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 2L14 14M14 2L2 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'

function buildDialog() {
  const overlay = el('div', { class: 'private-gate', hidden: '' })
  const panel = el('div', {
    class: 'private-gate__panel',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'private-gate-title',
    'aria-describedby': 'private-gate-desc',
  })
  const close = el('button', { type: 'button', class: 'private-gate__close', 'aria-label': 'Close', html: ICON_CLOSE })
  const title = el('h2', { id: 'private-gate-title', class: 'private-gate__title', text: COPY.title })
  const desc = el('p', { id: 'private-gate-desc', class: 'private-gate__desc', text: COPY.desc })
  const input = el('input', {
    type: 'password',
    class: 'private-gate__input',
    placeholder: COPY.placeholder,
    'aria-label': 'Password',
    autocomplete: 'current-password',
    autocapitalize: 'off',
    spellcheck: 'false',
  })
  const submit = el('button', { type: 'submit', class: 'private-gate__submit', 'aria-label': 'Submit', html: `${ICON_ARROW}<span class="private-gate__spinner" aria-hidden="true"></span>` })
  const remember = el('input', { type: 'checkbox', class: 'private-gate__check' })
  const rememberLabel = el('label', { class: 'private-gate__remember' }, [remember, COPY.remember])
  const form = el('form', { class: 'private-gate__form', novalidate: '' }, [
    el('div', { class: 'private-gate__field' }, [input, submit]),
    rememberLabel,
  ])
  const error = el('p', { class: 'private-gate__error', role: 'alert' }) // 틀렸을 때 글자를 넣어 스크린 리더가 읽게 한다
  const status = el('p', { class: 'private-gate__status', 'aria-live': 'polite' })

  panel.append(close, title, desc, form, error, status)
  overlay.append(panel)
  document.body.append(overlay)

  close.addEventListener('click', closeDialog)

  // 배경(패널 바깥)을 눌렀다 뗐을 때만 닫는다. 입력창에서 드래그하다 밖에서 놓은 경우는 닫지 않는다.
  let downOnBackdrop = false
  overlay.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === overlay })
  overlay.addEventListener('click', (e) => {
    if (downOnBackdrop && e.target === overlay) closeDialog()
    downOnBackdrop = false
  })

  overlay.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      closeDialog()
    } else if (e.key === 'Tab') {
      trapFocus(e, panel)
    }
  })

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    check()
  })

  return { overlay, panel, input, submit, remember, error, status }
}

function trapFocus(e, panel) {
  const focusable = [...panel.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])')]
    .filter((n) => !n.disabled && n.offsetParent !== null)
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
    e.preventDefault()
    first.focus()
  }
}

function setBusy(busy) {
  dialog.panel.toggleAttribute('aria-busy', busy)
  dialog.panel.classList.toggle('is-busy', busy)
  dialog.submit.disabled = busy
  dialog.input.readOnly = busy
  dialog.status.textContent = busy ? COPY.checking : ''
}

function setBackgroundInert(inert) {
  for (const child of document.body.children) {
    if (child !== dialog.overlay) child.toggleAttribute('inert', inert)
  }
}

function openDialog(url, trigger) {
  if (!dialog) dialog = buildDialog()
  state = { url, trigger, token: {} }
  dialog.error.textContent = ''
  dialog.input.value = ''
  dialog.remember.checked = false
  setBusy(false)
  dialog.overlay.hidden = false
  document.documentElement.classList.add('private-gate-open')
  setBackgroundInert(true)
  dialog.input.focus()
  loadConfig(url).catch(() => {}) // 입력하는 동안 미리 받아 둔다
}

function closeDialog() {
  if (!state) return
  const { trigger } = state
  state = null
  dialog.overlay.hidden = true
  document.documentElement.classList.remove('private-gate-open')
  setBackgroundInert(false)
  setBusy(false)
  if (trigger && document.contains(trigger)) trigger.focus()
}

async function check() {
  if (!state || dialog.panel.classList.contains('is-busy')) return
  const current = state
  const password = dialog.input.value
  if (!password) {
    dialog.input.focus()
    return
  }
  dialog.error.textContent = '' // 다시 틀리면 새로 넣어서 스크린 리더가 다시 읽는다
  setBusy(true)
  let config
  try {
    config = await loadConfig(current.url)
  } catch {
    // 설정을 못 읽으면 원래 링크로 보낸다. 상세 페이지의 StatiCrypt 로그인이 대신 뜬다.
    if (state === current) go(current.url)
    return
  }
  let hashedPassword = null
  try {
    hashedPassword = await verify(password, config)
  } catch {
    hashedPassword = null // 복호화 실패 = 틀린 비밀번호로 본다
  }
  if (state !== current) return // 확인하는 동안 닫혔다
  if (hashedPassword) {
    dialog.status.textContent = ''
    go(current.url, hashedPassword, dialog.remember.checked)
    return
  }
  setBusy(false)
  dialog.error.textContent = COPY.error
  dialog.input.value = ''
  dialog.input.focus()
}

// ---- 링크 가로채기 ----
function onClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = e.target.closest && e.target.closest('a[href]')
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
  const url = privateTarget(link)
  if (!url) return
  if (isRemembered()) return // 상세 페이지가 저장된 값으로 바로 연다
  try {
    e.preventDefault()
    openDialog(url, link)
  } catch {
    location.href = url.href // 팝업을 못 띄우면 원래대로 이동
  }
}

function init() {
  if (!supported) return
  // 팝업 스타일은 이 스크립트 옆의 css/private-gate.css. 페이지에는 script 태그 하나만 넣으면 된다.
  const css = el('link', { rel: 'stylesheet', href: new URL('../css/private-gate.css', import.meta.url).href })
  document.head.append(css)
  document.addEventListener('click', onClick)
}

try { init() } catch { /* 실패하면 아무것도 가로채지 않는다 = 원래 링크로 이동 */ }
