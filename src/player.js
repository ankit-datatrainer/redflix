import { icon, escapeHTML, formatTime } from './ui.js'
import { all, catalog } from './catalog.js'

let api
function youtube() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!api)
    api = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = () => resolve(window.YT)
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.onerror = () => {
        api = null
        script.remove()
        reject(new Error('YouTube player API is unavailable'))
      }
      document.head.append(script)
    })
  return api
}

export function mountPlayer(main, id, { profile, save, muted }) {
  const title = catalog[id]
  const next = catalog[all[(all.indexOf(id) + 1) % all.length]]
  const resume = profile.history[id]?.time || 0
  const start = resume >= 4 ? Math.floor(resume) : 0
  const params = new URLSearchParams({
    autoplay: 1,
    rel: 0,
    playsinline: 1,
    enablejsapi: 1,
    origin: location.origin,
    start,
    mute: muted ? 1 : 0,
  })
  main.innerHTML = `<section class="watch-page" aria-labelledby="watch-title">
    <div class="player-head">
      <a class="watch-back" href="#/home" data-watch-back>${icon('back', 23)}<span>Back to browse</span></a>
      <div class="playing-title">
        <p>${title.edition ? escapeHTML(title.edition) + ' · ' : ''}Trailer</p>
        <h1 id="watch-title">${escapeHTML(title.title)}</h1>
      </div>
    </div>
    <div class="watch-stage">
      <div class="screen">
        <iframe src="https://www.youtube-nocookie.com/embed/${title.video}?${params}" title="${escapeHTML(title.title)} trailer" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
      </div>
    </div>
    <p class="play-error" role="status" hidden>Playback is unavailable here. Try opening this trailer on YouTube.</p>
    <div class="player-foot">
      <a class="youtube-link" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${title.video}">Open on YouTube ${icon('link', 16)}</a>
      ${start ? `<button id="restart" title="Resume point ${formatTime(start)}">${icon('restart', 17)} Start over</button>` : ''}
      <a class="next-video" href="#/watch/${next.id}" data-watch title="${escapeHTML(next.title)}">Next trailer ${icon('skip', 17)}</a>
    </div>
    <p class="watch-description">${escapeHTML(title.description)}</p>
  </section>`
  const iframe = main.querySelector('iframe')
  const restart = main.querySelector('#restart')
  const error = main.querySelector('.play-error')
  let player,
    interval,
    active = true,
    started = false,
    ended = false
  if (restart)
    restart.onclick = () => {
      if (player?.seekTo) {
        player.seekTo(0, true)
        player.playVideo()
      } else {
        profile.history[id].time = 0
        save()
        params.set('start', '0')
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + title.video + '?' + params
      }
      restart.hidden = true
      iframe.focus()
    }
  function record() {
    if (!started || !player?.getCurrentTime) return
    const duration = player.getDuration()
    const time = player.getCurrentTime()
    if (!duration || !Number.isFinite(time)) return
    profile.history[id] = { date: Date.now(), duration, time: ended || time >= duration - 3 ? 0 : time }
    save()
  }
  // The iframe keeps its native controls even if the optional tracking API is blocked.
  youtube()
    .then((YT) => {
      if (!active) return
      player = new YT.Player(iframe, {
        events: {
          onError: () => {
            if (active) error.hidden = false
          },
          onStateChange: ({ data }) => {
            if (!active) return
            if (data === 1) {
              started = true
              ended = false
              if (!interval) interval = setInterval(record, 3000)
            } else {
              clearInterval(interval)
              interval = null
            }
            if (data === 0) ended = true
            if ([0, 1, 2].includes(data)) record()
          },
        },
      })
    })
    .catch(() => {}) // Native playback is independent of the tracking API.
  window.addEventListener('pagehide', record)
  return () => {
    active = false
    clearInterval(interval)
    window.removeEventListener('pagehide', record)
    record()
    player?.destroy()
  }
}
