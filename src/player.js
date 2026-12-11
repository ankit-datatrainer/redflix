import { $, icon, button, escapeHTML, formatTime } from './ui.js'
import { catalog } from './catalog.js'

let api
function youtube() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!api)
    api = new Promise((resolve) => {
      window.onYouTubeIframeAPIReady = () => resolve(window.YT)
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.onerror = () => {
        api = null
      }
      document.head.append(script)
    })
  return api
}

const cinema = $('#cinema')
let release
export function play(id, profile, save, nextId, muted) {
  release?.()
  const title = catalog[id]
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
  cinema.innerHTML = `
    <div class="player-head">
      <div><small>${title.edition ? title.edition + ' · ' : ''}Trailer</small><h2>${escapeHTML(title.title)}</h2></div>
      ${button('close-player', 'close', 'Close player')}
    </div>
    <div class="screen">
      <span class="loader" aria-hidden="true"></span>
      <iframe src="https://www.youtube-nocookie.com/embed/${title.video}?${params}" title="${escapeHTML(title.title)} trailer" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
    </div>
    <p class="play-error" role="status" hidden>Playback is unavailable here. Try opening this trailer on YouTube.</p>
    <div class="player-foot">
      <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${title.video}">Open on YouTube ${icon('link', 16)}</a>
      ${start ? `<button id="restart" title="Resume point ${formatTime(start)}">${icon('restart', 17)} Start over</button>` : ''}
      <button id="next-video">Next trailer ${icon('skip', 17)}</button>
    </div>`
  if (!cinema.open) cinema.showModal()
  const iframe = cinema.querySelector('iframe')
  let player,
    interval,
    active = true,
    started = false,
    ended = false
  $('#next-video').onclick = () => play(nextId(id), profile, save, nextId, muted)
  if (start)
    $('#restart').onclick = () => {
      if (player?.seekTo) {
        player.seekTo(0, true)
        player.playVideo()
        $('#restart').hidden = true
      } else {
        delete profile.history[id]
        play(id, profile, save, nextId, muted)
      }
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
  youtube().then((YT) => {
    if (!active) return
    player = new YT.Player(iframe, {
      events: {
        onError: () => {
          if (active) $('.play-error').hidden = false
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
  window.addEventListener('pagehide', record)
  release = () => {
    active = false
    clearInterval(interval)
    window.removeEventListener('pagehide', record)
    record()
    player?.destroy()
    cinema.replaceChildren()
    release = null
  }
}
cinema.addEventListener('close', () => release?.())
