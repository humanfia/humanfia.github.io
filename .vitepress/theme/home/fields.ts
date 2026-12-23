import { Stage, clamp, easeInOut, lerp, span } from './motion'

/** A pointer position as -1..1 on each axis, eased toward rather than jumped to. */
class Pointer {
  x = 0
  y = 0
  private tx = 0
  private ty = 0
  private readonly onMove = (e: PointerEvent) => {
    this.tx = (e.clientX / innerWidth) * 2 - 1
    this.ty = (e.clientY / innerHeight) * 2 - 1
  }
  constructor() {
    addEventListener('pointermove', this.onMove, { passive: true })
  }
  step(k = 0.05) {
    this.x += (this.tx - this.x) * k
    this.y += (this.ty - this.y) * k
  }
  destroy() {
    removeEventListener('pointermove', this.onMove)
  }
}

// ------------------------------------------------------------------------------------ stack

const AGENTS = ['claude', 'codex', 'dsh', 'agy', 'grok', 'kimi', 'qwen', 'pi', 'omp', 'opencode', 'mimo', 'mcode', 'cursor-agent']
const LAYERS = ['FLOWS', 'RUNTIME', 'AGENTS', 'RESULTS']
// Where the work lands, unnamed: the home page speaks of results, not of the projects that
// produced them, so a new project does not need a new circle.
const APPS: [number, number][] = [[-0.55, 0.35], [0.15, -0.5], [0.6, 0.45]]

interface Mote { x: number; z: number; phase: number; speed: number; size: number }

/** Rotate about y by `yaw`, then about x by `pitch`, then perspective. `depth` is the camera's
 *  distance in the same units as the point, so a smaller number is a wider lens. */
function project(x: number, y: number, z: number, yaw: number, pitch: number, depth: number) {
  const cy = Math.cos(yaw)
  const sy = Math.sin(yaw)
  const x1 = x * cy + z * sy
  const z1 = -x * sy + z * cy
  const cp = Math.cos(pitch)
  const sp = Math.sin(pitch)
  const y2 = y * cp - z1 * sp
  const z2 = y * sp + z1 * cp
  const f = depth / (depth + z2)
  return { x: x1 * f, y: y2 * f, f, z: z2 }
}

/** The page's colours, read off the CSS variables, so the canvas follows the theme like
 *  everything else instead of keeping a second copy of the palette. */
function palette(el: Element) {
  const css = getComputedStyle(el)
  const read = (name: string) => css.getPropertyValue(name).trim() || '#000'
  return { ink: read('--h-ink'), ink3: read('--h-ink-3'), green: read('--h-green'), plane: read('--h-bg-alt'), bg: read('--h-bg') }
}

/**
 * The architecture, as four flat planes in space: flows over the runtime over the agents over the
 * results. As the reader moves down the four paragraphs beside it, one per layer, the stack
 * turns and one layer at a time is the subject, edged in the page's one green; and work falls
 * through all four as small square blocks.
 *
 * `target` is set from the scroll, 0..1 across the four paragraphs; `progress` follows it on a
 * critically damped spring, so a flick of the wheel turns the stack rather than jumping it.
 */
export class StackField {
  target = 0
  progress = 0
  private colors = { ink: '#000', ink3: '#888', green: '#f00', plane: '#eee', bg: '#fff' }
  private velocity = 0
  private last = 0
  private readonly motes: Mote[]
  private readonly stage: Stage
  private readonly pointer = new Pointer()

  constructor(private readonly canvas: HTMLCanvasElement, private readonly still: boolean) {
    this.motes = Array.from({ length: innerWidth < 720 ? 70 : 130 }, () => ({
      x: (Math.random() * 2 - 1) * 0.82,
      z: (Math.random() * 2 - 1) * 0.82,
      phase: Math.random(),
      speed: 0.1 + Math.random() * 0.1,
      size: Math.random() < 0.85 ? 1 : 1.8,
    }))
    this.recolor()
    this.stage = new Stage(canvas, (t, s) => this.draw(t, s), !still)
  }

  /** Re-read the palette. Called after the theme flips, a frame late so the class is on <html>. */
  recolor() {
    requestAnimationFrame(() => {
      this.colors = palette(this.canvas)
      this.stage?.frame()
    })
  }

  focus(k: number) {
    return clamp(1 - Math.abs(this.progress * LAYERS.length - 0.5 - k) * 1.15)
  }

  private follow(time: number) {
    const dt = Math.min(0.05, Math.max(0, time - this.last))
    this.last = time
    if (this.still || !dt) {
      this.progress = this.target
      return
    }
    // A critically damped spring: no overshoot, about a third of a second to arrive.
    const w = 11
    const a = w * w * (this.target - this.progress) - 2 * w * this.velocity
    this.velocity += a * dt
    this.progress += this.velocity * dt
  }

  private draw(time: number, { ctx, width, height }: Stage) {
    const t = this.still ? 0 : time
    this.follow(time)
    this.pointer.step(0.04)
    const { ink, ink3, green, plane } = this.colors
    const p = this.progress
    const narrow = width < 640
    const unit = Math.min(width * (narrow ? 0.3 : 0.25), height * 0.3)
    // The stack sits a little right of centre, clear of the paragraphs on its left.
    const cx = width / 2 + unit * (narrow ? 0 : 0.3)
    const cy = height / 2 + unit * 0.05
    const gap = this.still ? 0.56 : lerp(0.3, 0.56, easeInOut(span(p, 0, 0.2)))
    const yaw = 0.55 + p * 0.85 + this.pointer.x * 0.18
    const pitch = 0.6 + this.pointer.y * 0.06
    const levels = LAYERS.map((_, k) => (k - 1.5) * gap - this.focus(k) * 0.07)
    const P = (x: number, y: number, z: number) => {
      const q = project(x, y, z, yaw, pitch, 5)
      return { x: cx + q.x * unit, y: cy + q.y * unit, f: q.f, z: q.z }
    }
    const mono = (weight: number, size: number) =>
      `${weight} ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`

    ctx.clearRect(0, 0, width, height)

    // Planes, bottom first: the camera is above the stack, so the lowest is the furthest away.
    // Flat and opaque, like cut paper laid over cut paper; the one in focus is edged in green.
    for (let k = LAYERS.length - 1; k >= 0; k--) {
      const y = levels[k]
      const on = this.focus(k)
      const c = [P(-1, y, -1), P(1, y, -1), P(1, y, 1), P(-1, y, 1)]
      ctx.beginPath()
      c.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)))
      ctx.closePath()
      ctx.globalAlpha = 0.9
      ctx.fillStyle = plane
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.lineWidth = 1 + on * 1.5
      ctx.strokeStyle = on > 0.05 ? green : ink
      ctx.globalAlpha = 0.55 + on * 0.45
      ctx.stroke()
      // One rule across each plane on the diagonal, the mark's own construction line.
      const r0 = P(-1, y, 0.6)
      const r1 = P(1, y, -0.2)
      ctx.beginPath()
      ctx.moveTo(r0.x, r0.y)
      ctx.lineTo(r1.x, r1.y)
      ctx.lineWidth = 1
      ctx.strokeStyle = ink
      ctx.globalAlpha = 0.12 + on * 0.2
      ctx.stroke()
      // The label hangs off whichever corner is leftmost right now, so it never sits on a plane.
      const label = c.reduce((a, b) => (b.x < a.x ? b : a))
      ctx.font = mono(700, narrow ? 11 : 12)
      ctx.fillStyle = on > 0.05 ? green : ink
      ctx.globalAlpha = 0.6 + on * 0.4
      ctx.textAlign = 'right'
      ctx.fillText(LAYERS[k], Math.max(label.x - 12, ctx.measureText(LAYERS[k]).width + 4), label.y + 4)
    }

    // Work falling through the stack, as small square blocks: always there, busiest while the
    // runtime is the subject.
    const top = levels[0] - 0.35
    const bottom = levels[3] + 0.35
    const busy = 0.4 + this.focus(1) * 0.6
    ctx.fillStyle = ink
    for (const m of this.motes) {
      const u = (m.phase + t * m.speed) % 1
      const q = P(m.x, lerp(top, bottom, u), m.z)
      const s = 2.6 * m.size * q.f * (unit / 260)
      ctx.globalAlpha = clamp(span(u, 0, 0.1) * span(1 - u, 0, 0.1)) * busy * 0.7
      ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s)
    }

    // The agents: names on a ring around their layer, the ring turning.
    const agentsOn = this.focus(2)
    ctx.textAlign = 'center'
    AGENTS.forEach((name, i) => {
      const a = (i / AGENTS.length) * Math.PI * 2 + t * 0.2
      const q = P(Math.cos(a) * 1.55, levels[2], Math.sin(a) * 1.55)
      const near = clamp(0.5 - q.z / 3)
      ctx.globalAlpha = (0.15 + agentsOn * 0.85) * (0.35 + 0.65 * near)
      ctx.font = mono(600, Math.max(11, Math.round((narrow ? 11 : 12.5) * q.f * (1 + agentsOn * 0.25))))
      ctx.fillStyle = agentsOn > 0.3 ? ink : ink3
      ctx.fillText(name, q.x, q.y)
    })

    // The results: green circles on the bottom plane, where a flow's work is graded.
    const appsOn = this.focus(3)
    for (const [x, z] of APPS) {
      const q = P(x, levels[3], z)
      const pulse = 1 + 0.08 * Math.sin(t * 2 + x * 3)
      const s = (4 + appsOn * 5) * q.f * pulse * (unit / 260)
      ctx.globalAlpha = 0.35 + appsOn * 0.65
      ctx.fillStyle = green
      ctx.beginPath()
      ctx.arc(q.x, q.y, s, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.globalAlpha = 1
  }

  update() {
    if (this.still) this.stage.frame()
  }

  destroy() {
    this.stage.destroy()
    this.pointer.destroy()
  }
}
