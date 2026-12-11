import {
  House,
  Search,
  TvMinimal,
  Clapperboard,
  LayoutGrid,
  Bookmark,
  Settings,
  Bell,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
  Check,
  Info,
  X,
  ExternalLink,
  History,
  ArrowLeft,
  Trash2,
  Pencil,
  RotateCcw,
  SkipForward,
  CirclePause,
  CirclePlay,
} from 'lucide'

const icons = {
  home: House,
  search: Search,
  series: TvMinimal,
  movies: Clapperboard,
  genres: LayoutGrid,
  list: Bookmark,
  settings: Settings,
  bell: Bell,
  down: ChevronDown,
  up: ChevronUp,
  prev: ChevronLeft,
  next: ChevronRight,
  play: Play,
  plus: Plus,
  check: Check,
  info: Info,
  close: X,
  link: ExternalLink,
  history: History,
  back: ArrowLeft,
  clear: Trash2,
  edit: Pencil,
  restart: RotateCcw,
  skip: SkipForward,
  pause: CirclePause,
  resume: CirclePlay,
}

export function icon(name, size = 22) {
  const svg = icons[name]
    .map(
      ([tag, attributes]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attributes)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg}</svg>`
}

export const button = (action, symbol, label, cls = 'round', size = 22) =>
  `<button class="${cls}" data-act="${action}" aria-label="${label}" title="${label}">${icon(symbol, size)}</button>`

export function escapeHTML(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function formatTime(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}

export const $ = (selector) => document.querySelector(selector)
let toastTimeout
export function toast(message) {
  const element = $('#toast')
  element.textContent = message
  element.classList.add('visible')
  clearTimeout(toastTimeout)
  toastTimeout = setTimeout(() => element.classList.remove('visible'), 2300)
}
