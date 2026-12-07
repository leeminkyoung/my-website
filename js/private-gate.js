// Password dialog for private case studies, shown on the home page before navigating.
//
// - Fetches the StatiCrypt-encrypted target page, reads its staticryptConfig, and verifies the
//   password with the same cryptoEngine (hash, HMAC check, decrypt).
// - On success, opens the page with `#staticrypt_pwd=<hash>` (plus `&remember_me` if checked);
//   the page template decrypts automatically and clears the hash from the URL.
// - If already remembered, or if fetch / Web Crypto fails, navigates directly and the page's
//   own StatiCrypt login handles it.

import cryptoEngine from './vendor/staticrypt-crypto-engine.js'

// Private pages (match file names in private-src/)
const PRIVATE_PAGES = [
  'ads-agent-threads.html',
  'ads-agent-explore-panel.html',
  'a3c-threads.html',
  'brand-refresh.html',
  'aaa.html',
]

// Same keys as templateConfig in tools/staticrypt-template.html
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

// ---- Target page detection ----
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
    // Same rule as StatiCrypt: expired if an expiration exists and has passed
    return !(expiration && Date.now() > parseInt(expiration, 10))
  } catch {
    return false
  }
}

// ---- StatiCrypt config loading / verification ----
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
    promise.catch(() => configCache.delete(key)) // Retry on next call if it failed
    configCache.set(key, promise)
  }
  return configCache.get(key)
}

// Same layout as StatiCrypt codec.decode: first 64 chars = HMAC, rest = IV + ciphertext.
// Legacy-hash retries are skipped; this site only uses 3.x hashes.
async function verify(password, { encrypted, salt }) {
  const hashedPassword = await cryptoEngine.hashPassword(password, salt)
  const hmac = encrypted.substring(0, 64)
  const message = encrypted.substring(64)
  if ((await cryptoEngine.signMessage(hashedPassword, message)) !== hmac) return null
  await cryptoEngine.decrypt(message, hashedPassword) // Confirm decryption actually succeeds
  return hashedPassword
}

function go(url, hashedPassword, remember) {
  const next = new URL(url.href)
  if (hashedPassword) next.hash = `staticrypt_pwd=${hashedPassword}${remember ? '&remember_me' : ''}`
  location.href = next.href
}

// ---- Dialog ----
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
  const error = el('p', { class: 'private-gate__error', role: 'alert' }) // Filled on error so screen readers announce it
  const status = el('p', { class: 'private-gate__status', 'aria-live': 'polite' })

  panel.append(close, title, desc, form, error, status)
  overlay.append(panel)
  document.body.append(overlay)

  close.addEventListener('click', closeDialog)

  // Close only when both press and release happen on the backdrop, not on a drag out of the input.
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
  loadConfig(url).catch(() => {}) // Prefetch while the user types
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
  dialog.error.textContent = '' // Reset so a repeated error is announced again
  setBusy(true)
  let config
  try {
    config = await loadConfig(current.url)
  } catch {
    // If the config can't be loaded, fall back to the page's own StatiCrypt login.
    if (state === current) go(current.url)
    return
  }
  let hashedPassword = null
  try {
    hashedPassword = await verify(password, config)
  } catch {
    hashedPassword = null // Decryption failure means a wrong password
  }
  if (state !== current) return // Dialog was closed during verification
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

// ---- Link interception ----
function onClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = e.target.closest && e.target.closest('a[href]')
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
  const url = privateTarget(link)
  if (!url) return
  if (isRemembered()) return // The page opens with the stored passphrase
  try {
    e.preventDefault()
    openDialog(url, link)
  } catch {
    location.href = url.href // Fall back to normal navigation
  }
}

function init() {
  if (!supported) return
  // Loads css/private-gate.css so pages only need the script tag.
  const css = el('link', { rel: 'stylesheet', href: new URL('../css/private-gate.css', import.meta.url).href })
  document.head.append(css)
  document.addEventListener('click', onClick)
}

try { init() } catch { /* On failure, links behave normally */ }
