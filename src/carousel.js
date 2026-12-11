const slideDuration = 7000

export function setupCarousel(root, { advance, rotates, motion }) {
  const progress = root.querySelector('.slide-progress')
  const hovered = matchMedia('(hover: hover) and (pointer: fine)')
  let elapsed = 0
  let lastTime = 0
  let frame = 0
  let visible = false
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5
      if (visible) schedule()
      else stop()
    },
    { threshold: 0.5 },
  )
  observer.observe(root)

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    lastTime = 0
  }
  function schedule() {
    if (!frame && visible && !document.hidden && rotates()) frame = requestAnimationFrame(tick)
  }
  function tick(now) {
    frame = 0
    const paused =
      document.querySelector('dialog[open]') ||
      root.querySelector('.feature :focus, .picker :focus-visible') ||
      (hovered.matches && root.querySelector('.feature:hover, .picker:hover'))
    if (!paused && lastTime) elapsed += Math.min(now - lastTime, 100)
    lastTime = now
    if (elapsed >= slideDuration) {
      advance()
    } else {
      if (motion()) progress.style.transform = `scaleX(${elapsed / slideDuration})`
      schedule()
    }
  }
  function reset() {
    stop()
    elapsed = 0
    progress.style.transform = 'scaleX(0)'
    schedule()
  }
  function visibilityChanged() {
    if (document.hidden) stop()
    else schedule()
  }
  function move(event) {
    if (event.pointerType !== 'mouse' || !motion()) return
    const bounds = root.getBoundingClientRect()
    root.style.setProperty('--art-x', ((event.clientX - bounds.left) / bounds.width - 0.5) * 18 + 'px')
    root.style.setProperty('--art-y', ((event.clientY - bounds.top) / bounds.height - 0.5) * 12 + 'px')
  }
  function center() {
    root.style.removeProperty('--art-x')
    root.style.removeProperty('--art-y')
  }
  let touch
  function touchStart(event) {
    touch = event.touches.length === 1 ? event.touches[0] : null
  }
  function touchEnd(event) {
    if (!touch) return
    const dx = event.changedTouches[0].clientX - touch.clientX
    const dy = event.changedTouches[0].clientY - touch.clientY
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(-Math.sign(dx))
    touch = null
  }
  document.addEventListener('visibilitychange', visibilityChanged)
  root.addEventListener('pointermove', move)
  root.addEventListener('pointerleave', center)
  root.addEventListener('touchstart', touchStart, { passive: true })
  root.addEventListener('touchend', touchEnd)
  root.addEventListener('touchcancel', () => {
    touch = null
  })
  return {
    reset,
    dispose() {
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibilityChanged)
    },
  }
}
