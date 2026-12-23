import { gsap } from 'gsap'
import { PIECES } from './logo'

// The plates and their labels share the same projection. SVG can interpolate the six
// matrix coefficients and the corners together, without measuring layout on each frame.
function plate(index: number, tilted: boolean) {
  const [a, b, c, d] = tilted ? [.76, -.34, .76, .34] : [1, -1 / 3, 0, 1]
  const y = (index - 1) * (tilted ? 96 : 94)
  const w = 210
  const h = tilted ? 78 : 33
  const point = (u: number, v: number, depth = 0) => `${a * u + c * v},${y + b * u + d * v + depth}`
  const depth = tilted ? 18 : 0
  return {
    transform: `matrix(${a} ${b} ${c} ${d} 0 ${y})`,
    top: [point(-w, -h), point(w, -h), point(w, h), point(-w, h)].join(' '),
    edge: [point(-w, h), point(w, h), point(w, -h), point(w, -h, depth), point(w, h, depth), point(-w, h, depth)].join(' '),
  }
}

export const markPoints = Object.values(PIECES).map(piece =>
  piece.map(([x, y]) => `${x * 3 - 138},${y * 3 - 169}`).join(' '),
)

export function createFilm(root: HTMLElement, caption: (phase: string) => void) {
  const q = gsap.utils.selector(root)
  const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'power2.inOut', duration: 1 } })
  const signal = q('.signal')
  const home = { cx: signal[0].getAttribute('cx'), cy: signal[0].getAttribute('cy'), r: signal[0].getAttribute('r') }

  tl.to(q('.timeline i'), { scaleX: 1, ease: 'none', duration: 14 }, 0)
    .to(q('.dial'), { rotation: 120, svgOrigin: '330 265', duration: 14, ease: 'none' }, 0)
    .to(q('.orbit'), { scale: 1.6, opacity: 0, svgOrigin: '444 132', duration: 1.4 }, .25)
    .to(q('.guides'), { opacity: 0, duration: .65 }, 2)
    .to(signal, { attr: { cx: -244, cy: 81, r: 22 } }, 2)
    .call(() => caption('Parallel jobs'), [], 2.6)

  q('.plane').forEach((plane, i) => {
    const flat = plate(i, false)
    const raised = plate(i, true)
    const edge = q('.edge')[i]
    const surface = q('.surface')[i]
    tl.to(plane, { attr: { points: flat.top } }, 2 + i * .1)
      .set(edge, { attr: { points: flat.edge }, opacity: 1 }, 3.4)
      .to(surface, { opacity: 1, duration: .45 }, 3.15 + i * .1)
      .to(q('.job')[i], { attr: { cx: 130 }, duration: 2.4 }, 3.45 + i * .25)
      .to(plane, { attr: { points: raised.top } }, 5.6)
      .to(surface, { attr: { transform: raised.transform } }, 5.6)
      .to(edge, { attr: { points: raised.edge } }, 5.6)
      .to([edge, surface], { opacity: 0, duration: .5 }, 10.85)
      .to(plane, { attr: { points: markPoints[i] }, duration: 1.5 }, 10.85 + i * .08)
  })

  tl.to(signal, { attr: { r: 0 }, duration: .45 }, 3.2)
    .call(() => caption('Workspaces'), [], 5.6)
    // Keep the near edges inside the 660 × 530 frame, including the 18-unit lip.
    .to(q('.camera'), { attr: { transform: 'translate(-42 -10) scale(1.19)' } }, 6.55)
    .to(q('.camera'), { attr: { transform: 'translate(0 0) scale(0.21)' }, duration: 1.5 }, 7.65)
    .call(() => caption('One network'), [], 8.2)
    .fromTo(q('.network'), { opacity: 0, scale: 1.09, svgOrigin: '0 0' },
      { opacity: 1, scale: 1, duration: 1.15 }, 8.05)
    .from(q('.machine'), { opacity: 0, y: -24, stagger: .055, duration: .48 }, 8.5)
    .to(q('.network'), { opacity: 0, scale: .4, duration: .9 }, 10.65)
    .to(q('.camera'), { attr: { transform: 'translate(0 0) scale(1)' }, duration: 1.5 }, 10.45)
    .call(() => caption('One flow'), [], 11.4)
    .to(q('.guides'), { opacity: 1 }, 11.5)
    .to(signal, { attr: home, duration: 1.2 }, 11.6)
    .to(q('.orbit'), { scale: 1, opacity: 1 }, 12.1)
  return tl
}
