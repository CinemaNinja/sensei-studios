import { GLASS_CSS, mountGlassLayer } from './mount-layer'

const style = document.createElement('style')
style.id = 'liquid-glass-css'
style.textContent = GLASS_CSS
document.head.appendChild(style)

const BUTTONS = '.btn-primary, .btn-gold, .btn-orange, .btn-outline, .filter-btn'
const TINTED = { material: 'tinted' as const, pull: true, swell: true }
const CLEAR = {
  material: 'clear' as const,
  tint: 0.45,
  pull: true,
  swell: true,
  optics: {
    borderColor: '#ffffff',
    borderAlpha: 0.16,
  },
}

const cleanups = new WeakMap<Element, () => void>()
const watchers = new WeakMap<Element, ResizeObserver>()

function glassOptions(host: Element) {
  if (host.classList.contains('filter-btn')) {
    return {
      material: 'clear' as const,
      tint: 0.45,
      pull: false,
      swell: true,
      optics: {
        borderColor: '#ffffff',
        borderAlpha: 0.16,
      },
    }
  }
  return host.classList.contains('btn-primary') || host.classList.contains('btn-gold') || host.classList.contains('btn-orange') ? TINTED : CLEAR
}

function ensureHost(host: Element) {
  host.setAttribute('data-glass-host', '')
  let canvas = host.querySelector(':scope > canvas.hero-glass-lens')
  if (!(canvas instanceof HTMLCanvasElement)) {
    canvas = document.createElement('canvas')
    canvas.className = 'hero-glass-lens'
    canvas.setAttribute('aria-hidden', 'true')
    host.prepend(canvas)
  }
  return canvas
}

function release(host: Element) {
  cleanups.get(host)?.()
  cleanups.delete(host)
  const watcher = watchers.get(host)
  if (watcher) {
    watcher.disconnect()
    watchers.delete(host)
  }
}

function mountHost(host: Element) {
  if (cleanups.has(host)) return
  if (host instanceof HTMLElement && (host.offsetWidth < 2 || host.offsetHeight < 2)) return
  const stop = mountGlassLayer(ensureHost(host), glassOptions(host))
  cleanups.set(host, stop)
  const watcher = watchers.get(host)
  if (watcher) {
    watcher.disconnect()
    watchers.delete(host)
  }
}

function watch(host: Element) {
  ensureHost(host)
  mountHost(host)
  if (cleanups.has(host) || watchers.has(host)) return
  const watcher = new ResizeObserver(() => {
    mountHost(host)
  })
  watchers.set(host, watcher)
  watcher.observe(host)
}

function releaseTree(node: Node) {
  if (!(node instanceof Element)) return
  if (node.matches(BUTTONS)) release(node)
  node.querySelectorAll(BUTTONS).forEach(release)
}

function scan(root: ParentNode) {
  if (root instanceof Element && root.matches(BUTTONS)) watch(root)
  root.querySelectorAll(BUTTONS).forEach(watch)
}

function mountSiteButtons() {
  scan(document)
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (node instanceof Element) scan(node)
      })
      record.removedNodes.forEach(releaseTree)
    }
  })
  observer.observe(document.body, { childList: true, subtree: true })
}

mountSiteButtons()
