import '@fontsource-variable/inter/index.css'
import '@fontsource/bebas-neue/latin-400.css'
import './style.css'
import { catalog, all, featured, collections, filterTitles } from './catalog.js'
import { icon, button, $, escapeHTML, toast, formatTime } from './ui.js'
import { mountPlayer } from './player.js'
import { setupCarousel } from './carousel.js'

const main = $('#content'),
  panel = $('#panel')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const routes = {
  home: 'Home',
  search: 'Search',
  series: 'TV Shows',
  movies: 'Movies',
  genres: 'Genres',
  list: 'My List',
  history: 'Watch History',
}
const storageKey = 'redflix-v1'
const newProfile = (name) => ({ name, list: [], history: {}, seen: false })
let state = {
  user: 0,
  profiles: [newProfile('Guest'), newProfile('Family')],
  motion: !reduced.matches,
  muted: false,
  rotate: true,
}
try {
  const data = JSON.parse(localStorage.getItem(storageKey))
  if (data?.profiles?.[data.user]) {
    state = { ...state, ...data, rotate: data.rotateConfigured ? data.rotate : true }
  }
} catch {
  /* The session remains usable when storage is disabled. */
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    toast('Changes will only last for this visit')
  }
}
const profile = () => state.profiles[state.user]
const historyIds = () =>
  Object.keys(profile().history)
    .filter((id) => all.includes(id))
    .sort((a, b) => profile().history[b].date - profile().history[a].date)
const continueIds = () => historyIds().filter((id) => profile().history[id].time >= 4)
const genres = [...new Set(all.flatMap((id) => catalog[id].genres))].sort()
let page,
  section,
  genre = '',
  query = '',
  slide = 0,
  carousel,
  dispose,
  releasePlayer
const url = (name) => '#/' + name
const footer =
  '<footer>Redflix &nbsp; · &nbsp; Trailer collection <button data-act="credits">Credits</button></footer>'

function header() {
  $('#header').innerHTML = `
    <a class="brand" href="#/home" aria-label="Redflix home">REDFLIX</a>
    <div class="account">
      ${button('bell', 'bell', 'Notifications', 'bell' + (profile().seen ? '' : ' unread'), 23)}
      <button class="user" data-act="profiles" aria-label="Profiles and settings" aria-haspopup="dialog">
        <span class="avatar p${state.user}"></span>${icon('down', 17)}
      </button>
    </div>`
  $('#nav').innerHTML =
    Object.entries(routes)
      .filter(([key]) => key !== 'history')
      .map(
        ([key, name]) =>
          `<a href="${url(key)}" ${page === key ? 'aria-current="page"' : ''} aria-label="${name}">${icon(key, 24)}<span>${name}</span></a>`,
      )
      .join('') +
    `<button class="settings" data-act="settings" aria-label="Settings">${icon('settings', 23)}<span>Settings</span></button>`
}

function meta(t) {
  return `<div class="meta"><span>${t.year}</span><span>${t.format}</span><span>${t.language}</span>${t.id === 'stranger' ? '<b>16+</b>' : ''}</div>`
}
function tags(t) {
  return `<div class="tags">${t.genres.map((g) => `<a href="#/genres/${g}">${g}</a>`).join('')}</div>`
}
function listButton(id) {
  const added = profile().list.includes(id)
  return button(
    'list:' + id,
    added ? 'check' : 'plus',
    added ? 'Remove from My List' : 'Add to My List',
    'round save' + (added ? ' added' : ''),
    25,
  )
}
function actions(id, info = true) {
  const resume = profile().history[id]?.time >= 4
  return `<div class="actions">
    <a class="primary" href="${url('watch/' + id)}" data-watch>${icon('play', 21)}${resume ? 'Resume' : 'Watch'} Trailer</a>
    ${listButton(id)}
    ${info ? button('details:' + id, 'info', 'More information', 'round', 23) : ''}
  </div>`
}
function hero() {
  const rotateLabel = state.rotate ? 'Pause slideshow' : 'Resume slideshow'
  return `<section id="hero" aria-label="Featured titles" aria-roledescription="carousel">
    <div class="keyart"></div><div class="feature"></div>
    <div class="picker">
      ${button('prev', 'up', 'Previous featured title', 'step', 23)}
      ${featured.map((id, i) => `<button data-act="slide:${i}" class="thumb" title="${catalog[id].title}" aria-label="Show ${catalog[id].title}"><img src="/thumbs/${id}.webp" alt=""></button>`).join('')}
      ${button('next', 'down', 'Next featured title', 'step', 23)}
      ${button('rotate', state.rotate ? 'pause' : 'resume', rotateLabel, 'step rotation', 20)}
      <span class="slide-timeline" aria-hidden="true"><span class="slide-progress"></span></span>
    </div>
  </section>`
}
function showSlide(i, direction = Math.sign(i - slide)) {
  const root = $('#hero')
  if (!root) return
  slide = (i + featured.length) % featured.length
  const id = featured[slide],
    t = catalog[id]
  const art = $('.keyart')
  root.style.setProperty('--slide-from', direction < 0 ? '34px' : '-34px')
  const layer = document.createElement('div')
  layer.className = 'art-layer'
  const image = new Image()
  image.alt = ''
  image.className = 'art art-' + id
  image.fetchPriority = 'high'
  image.src = '/art/' + id + '.webp'
  layer.append(image)
  art.replaceChildren(layer)
  $('.feature').innerHTML = `<div class="summary ${id}">
    <div class="kicker"><img src="/r.svg" alt="Redflix">${t.type === 'movies' ? 'Film' : 'Series'}</div>
    <h1><img class="title-art" src="/logos/${id}.webp" alt="${t.title}"></h1>
    ${meta(t)}
    <p>${t.description}</p>
    ${tags(t)}${actions(id)}
  </div>`
  document.querySelectorAll('.thumb').forEach((el, j) => el.setAttribute('aria-pressed', j === slide))
  carousel?.reset()
  const nextArt = new Image()
  nextArt.fetchPriority = 'low'
  nextArt.src = '/art/' + featured[(slide + 1) % featured.length] + '.webp'
}

function card(id, wide = false) {
  const t = catalog[id],
    progress = profile().history[id]
  const control = wide ? `a href="${url('watch/' + id)}" data-watch` : `button data-act="details:${id}"`
  return `<${control} class="card${wide ? ' wide' : ''}" aria-label="${wide ? 'Resume ' : ''}${escapeHTML(t.title)}">
    <img src="/${wide ? 'art' : 'posters'}/${id}.webp" loading="lazy" alt="">
    <span class="preview">${icon('play', 20)}<strong>${escapeHTML(t.title)}</strong><small>${wide ? formatTime(progress.duration - progress.time) + ' left' : t.year + ' · ' + t.format}</small></span>
    ${progress?.time >= 4 ? `<span class="progress"><i style="width:${(100 * progress.time) / progress.duration}%"></i></span>` : ''}
  </${wide ? 'a' : 'button'}>`
}
function rail(key, name, ids, wide = false) {
  if (!ids.length) return ''
  return `<section class="rail" aria-label="${name}">
    <div class="rail-head"><h2>${name}</h2><a href="#/${wide ? 'history' : 'collection/' + key}">View All ${icon('next', 17)}</a></div>
    <div class="strip">
      <div class="track">${ids.map((id) => card(id, wide)).join('')}</div>
      ${button('left', 'prev', 'Scroll ' + name + ' left', 'scroll left', 30)}
      ${button('right', 'next', 'Scroll ' + name + ' right', 'scroll right', 30)}
    </div>
  </section>`
}
function updateArrows(track) {
  const left = track.parentElement.querySelector('.left')
  const right = track.parentElement.querySelector('.right')
  left.hidden = track.scrollLeft < 2
  right.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2
}
function syncRails() {
  document.querySelectorAll('.track').forEach((track) => {
    updateArrows(track)
    track.onscroll = () => updateArrows(track)
  })
}
window.addEventListener('resize', syncRails)
function home() {
  carousel?.dispose()
  dispose?.()
  dispose = null
  const rows = Object.entries(collections).map(([key, [name, ids]]) => rail(key, name, ids))
  rows.splice(
    1,
    0,
    '<div id="continue">' + rail('history', 'Continue Watching', continueIds(), true) + '</div>',
  )
  main.innerHTML = hero() + `<div class="rails">${rows.join('')}</div>` + footer
  syncRails()
  const root = $('#hero')
  carousel = setupCarousel(root, {
    advance: (step = 1) => showSlide(slide + step),
    rotates: () => state.rotate && !reduced.matches,
    motion: () => state.motion && !reduced.matches,
  })
  showSlide(slide)
  if (state.motion && !reduced.matches) {
    import('./embers.js')
      .then(({ embers }) => {
        if (root.isConnected) dispose = embers(root)
      })
      .catch(() => {}) // The page is usable without WebGL.
  }
}
function library() {
  const title = page === 'collection' ? collections[section][0] : routes[page]
  const filters = ['search', 'series', 'movies', 'genres'].includes(page)
  main.innerHTML = `<section class="library">
    <div class="heading"><h1>${title}</h1>${page === 'history' && historyIds().length ? button('clear', 'clear', 'Clear history') : ''}</div>
    ${page === 'search' ? `<label class="search">${icon('search', 26)}<input type="search" placeholder="Search movies, shows, genres or languages" aria-label="Search titles" value="${escapeHTML(query)}" autocomplete="off"></label>` : ''}
    ${filters ? `<div class="filters">${['', ...genres].map((g) => `<button aria-pressed="${genre === g}" data-act="genre:${g}">${g || 'All'}</button>`).join('')}</div>` : ''}
    <div id="results"></div>
  </section>`
  if (page === 'search') {
    const input = $('input[type=search]')
    input.focus()
    input.oninput = () => {
      query = input.value
      results()
    }
  }
  results()
}
function results() {
  let ids = all
  if (['series', 'movies'].includes(page)) ids = all.filter((id) => catalog[id].type === page)
  if (page === 'collection') ids = collections[section][1]
  if (page === 'list') ids = profile().list.filter((id) => all.includes(id))
  if (page === 'history') ids = historyIds()
  ids = filterTitles(ids, query, genre)
  const empty =
    page === 'list'
      ? ['list', 'Your list is empty', 'Use the + button on any title to save it here.']
      : page === 'history'
        ? ['history', 'No trailers watched yet', 'Trailers you play will appear here.']
        : ['search', 'No matching titles', 'Try another title or genre.']
  $('#results').innerHTML = ids.length
    ? `
    <p class="count" role="status">${ids.length} ${ids.length === 1 ? 'title' : 'titles'}</p>
    <div class="grid">${ids.map((id) => card(id)).join('')}</div>`
    : `<div class="empty">${icon(empty[0], 42)}<h2>${empty[1]}</h2><p>${empty[2]}</p><a href="#/home">Browse Home</a></div>`
}
function render() {
  const previousPage = page
  releasePlayer?.()
  releasePlayer = null
  panel.close()
  carousel?.dispose()
  carousel = null
  dispose?.()
  dispose = null
  const [key, slug] = location.hash.slice(2).split('/')
  const watching = key === 'watch' && Object.hasOwn(catalog, slug)
  page =
    watching || Object.hasOwn(routes, key) || (key === 'collection' && Object.hasOwn(collections, slug))
      ? key
      : 'home'
  section = slug
  const restore = previousPage === 'watch' ? history.state?.browse : null
  query = page === 'search' ? restore?.query || '' : ''
  genre = restore?.genre ?? (page === 'genres' && genres.includes(slug) ? slug : '')
  const title = watching
    ? catalog[slug].title + ' Trailer'
    : page === 'collection'
      ? collections[slug][0]
      : routes[page]
  document.title = title + ' · Redflix'
  document.body.classList.toggle('watching', watching)
  document.body.classList.toggle('still', !state.motion)
  if (watching) {
    releasePlayer = mountPlayer(main, slug, { profile: profile(), save, muted: state.muted })
    main.focus({ preventScroll: true })
  } else {
    header()
    if (page === 'home') home()
    else {
      library()
      main.insertAdjacentHTML('beforeend', footer)
    }
    if (previousPage === 'watch' && page !== 'search') main.focus({ preventScroll: true })
  }
  window.scrollTo(0, restore?.top || 0)
}
function modal(content, type = '') {
  panel.className = type
  panel.setAttribute('aria-labelledby', 'panel-title')
  panel.innerHTML = button('close', 'close', 'Close', 'round dismiss') + content
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
}
function details(id) {
  const t = catalog[id]
  const related = all.filter((key) => key !== id && catalog[key].genres.some((g) => t.genres.includes(g)))
  modal(
    `<div class="detail-bg"><img alt="" src="/art/${id}.webp"></div>
    <div class="detail-copy">
      <h2 id="panel-title">${escapeHTML(t.title)}</h2>
      ${meta(t)}<p>${t.description}</p>${tags(t)}
      ${t.edition ? `<small>${t.edition} trailer</small>` : ''}
      ${actions(id, false)}
      <h3>More Like This</h3>
      <div class="related">${related
        .slice(0, 4)
        .map((key) => card(key))
        .join('')}</div>
    </div>`,
    'detail',
  )
}
function profiles() {
  modal(`<h2 id="panel-title">Profiles</h2>
    ${state.profiles.map((p, i) => `<div class="profile-row"><button data-act="user:${i}"><span class="avatar p${i}"></span>${escapeHTML(p.name)} ${i === state.user ? icon('check', 18) : ''}</button>${button('edit:' + i, 'edit', 'Rename profile', 'plain', 18)}</div>`).join('')}
    <div class="links"><a href="#/list">${icon('list')}My List</a><a href="#/history">${icon('history')}Watch history</a><button data-act="settings">${icon('settings')}Settings</button></div>
    <p>Profiles and viewing activity are stored in this browser.</p>`)
}
function settings() {
  modal(`<h2 id="panel-title">Settings</h2>
    ${[
      ['motion', 'Cinematic effects'],
      ['rotate', 'Auto-rotate featured titles'],
      ['muted', 'Start trailers muted'],
    ]
      .map(
        ([key, label]) =>
          `<label class="setting">${label}<input type="checkbox" role="switch" data-key="${key}" ${state[key] ? 'checked' : ''}></label>`,
      )
      .join('')}
    <p>Device preferences for reduced motion take priority over cinematic effects.</p>
    <div class="links"><a href="#/history">${icon('history')}Watch history</a><button data-act="profiles">${icon('down')}Profiles</button></div>`)
  panel.querySelectorAll('input').forEach(
    (input) =>
      (input.onchange = () => {
        state[input.dataset.key] = input.checked
        if (input.dataset.key === 'rotate') state.rotateConfigured = true
        save()
        document.body.classList.toggle('still', !state.motion)
        if (page === 'home') home()
      }),
  )
}
function toggleList(id) {
  const list = profile().list
  const added = !list.includes(id)
  if (added) list.unshift(id)
  else list.splice(list.indexOf(id), 1)
  save()
  document.querySelectorAll(`[data-act="list:${id}"]`).forEach((el) => {
    const focused = document.activeElement === el
    const template = document.createElement('template')
    template.innerHTML = listButton(id)
    const replacement = template.content.firstElementChild
    el.replaceWith(replacement)
    if (focused) replacement.focus({ preventScroll: true })
  })
  if (page === 'list') results()
  if (!panel.open) toast(added ? 'Added to My List' : 'Removed from My List')
}
function notifications() {
  profile().seen = true
  save()
  $('.bell').classList.remove('unread')
  modal(
    `<h2 id="panel-title">Notifications</h2>${['wednesday', 'f1', 'panchayat']
      .map(
        (id) =>
          `<button class="notice" data-act="details:${id}"><img src="/art/${id}.webp" alt=""><span>${catalog[id].title}<small>${catalog[id].edition || 'Official'} trailer</small></span>${icon('next', 18)}</button>`,
      )
      .join('')}`,
  )
}
const actionsMap = {
  next: () => showSlide(slide + 1),
  prev: () => showSlide(slide - 1),
  slide: (i) => showSlide(Number(i)),
  rotate: (_, el) => {
    state.rotate = !state.rotate
    state.rotateConfigured = true
    save()
    el.innerHTML = icon(state.rotate ? 'pause' : 'resume', 20)
    el.title = state.rotate ? 'Pause slideshow' : 'Resume slideshow'
    el.setAttribute('aria-label', el.title)
    carousel.reset()
  },
  close: () => panel.close(),
  list: toggleList,
  details,
  profiles,
  settings,
  bell: notifications,
  user: (index) => {
    state.user = Number(index)
    save()
    render()
  },
  edit: (index) => {
    modal(
      `<h2 id="panel-title">Rename profile</h2><form><input aria-label="Profile name" required maxlength="22" value="${escapeHTML(state.profiles[index].name)}"><button class="primary">Save</button></form>`,
    )
    const input = $('form input')
    input.select()
    $('form').onsubmit = (e) => {
      e.preventDefault()
      if (!input.value.trim()) return
      state.profiles[index].name = input.value.trim()
      save()
      profiles()
    }
  },
  genre: (g, el) => {
    genre = g
    panel.close()
    document
      .querySelectorAll('.filters button')
      .forEach((btn) => btn.setAttribute('aria-pressed', btn === el))
    history.replaceState(null, '', url(page) + (page === 'genres' && g ? '/' + g : ''))
    results()
  },
  clear: () =>
    modal(
      `<h2 id="panel-title">Clear watch history?</h2><p>This will also remove saved playback positions for this profile.</p><button class="primary" data-act="confirm">Clear history</button>`,
    ),
  confirm: () => {
    profile().history = {}
    save()
    render()
  },
  credits: () =>
    modal(
      `<h2 id="panel-title">About Redflix</h2><p>Redflix is an independent trailer catalogue. All trailers play through YouTube. Titles, trademarks and artwork belong to their respective owners.</p><p>Artwork and metadata via <a href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a>. Redflix is independent of TMDB and the featured studios.</p><p>Inter and Bebas Neue fonts · Lucide icons · Three.js</p>`,
    ),
}
document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-act]')
  if (el) {
    const [action, arg] = el.dataset.act.split(':')
    if (['left', 'right'].includes(action)) {
      const track = el.parentElement.querySelector('.track')
      track.scrollBy({
        left: (action === 'left' ? -1 : 1) * track.clientWidth * 0.85,
        behavior: reduced.matches ? 'instant' : 'smooth',
      })
    } else actionsMap[action]?.(arg, el)
  }
  const link = event.target.closest('a[href^="#/"]')
  if (
    link &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey
  ) {
    if (link.hasAttribute('data-watch')) {
      event.preventDefault()
      if (page === 'watch') {
        history.replaceState(history.state, '', link.hash)
      } else {
        history.replaceState({ browse: { query, genre, top: scrollY } }, '')
        history.pushState({ fromBrowse: true }, '', link.hash)
      }
      render()
      return
    }
    if (link.hasAttribute('data-watch-back') && history.state?.fromBrowse) {
      event.preventDefault()
      history.back()
      return
    }
  }
  if (link && link.hash === location.hash) render()
})
panel.addEventListener('click', (e) => {
  if (e.target !== panel) return
  const box = panel.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    panel.close()
})
addEventListener('keydown', (e) => {
  if ($('dialog[open]') || e.target.tagName === 'INPUT' || e.altKey || e.metaKey || e.ctrlKey) return
  if (e.key === '/') {
    e.preventDefault()
    location.hash = url('search')
    $('input[type=search]')?.focus()
  }
  if (page === 'home' && scrollY < 80 && !e.target.closest('.rail')) {
    if (
      ['ArrowRight', 'ArrowLeft'].includes(e.key) ||
      (e.target.closest('.picker') && ['ArrowUp', 'ArrowDown'].includes(e.key))
    ) {
      e.preventDefault()
      showSlide(slide + (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1))
    }
  }
})
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 32), { passive: true })
addEventListener('hashchange', render)
reduced.addEventListener('change', () => {
  if (page === 'home') home()
})
render()
