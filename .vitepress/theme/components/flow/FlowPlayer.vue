<script setup lang="ts">
// A run of one flow, simulated and filmed: <FlowPlayer flow="rlar" />, or several with a strip to
// pick between, <FlowPlayer pick="ralph_loop,stateful_ralph" />.
//
// The scene comes from `theme/flows.ts` and is drawn only in the grammar of `grammar.ts`, so
// every flow on the site is filmed the same way. A GSAP timeline runs one number, the time in
// beats, and everything on screen -- the turns, the comets, the budget, the camera -- is a
// function of it (see `stage.ts`); so play, pause, a step to the next moment and dragging the
// scrubber are all just that number moving. It stops while scrolled out of sight. Under
// reduced motion nothing moves: the whole run is drawn at rest, every label showing, and the
// step buttons and the scrubber still move through it, a moment at a time, without a camera.
// No word is drawn too small to read (see `legible` in grammar.ts): where the whole run at
// rest would be, it is drawn at full size in a frame that scrolls along it, under a map of
// the whole run that shows where the frame is and takes it anywhere along it.
//
// On a flow's own page (`pageClass: flow-page`) the picture is a stage: taller, so the camera
// has room to close in. The line under it types itself out while the run plays -- how far it
// has got is worked out from `t` too, from when the line last changed -- and is whole the
// moment the run is paused, stepped or scrubbed, so a still moment always reads in full. The
// run as a list stays on the page for a screen reader, out of sight of everyone else.
//
// The bar names the flow by its full name (`titleOf`: `Ralph Loop`, `gen-idea`), with the id
// `-f` takes beside it as code (`ralph_loop`, `humanize1:gen-idea`); the strip of tabs, which
// only picks between pictures, names each by its full name alone.
import { gsap } from 'gsap'
import { useData } from 'vitepress'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'

import { SCENES, titleOf } from '../../flows'
import { probe } from './probe'
import FlowScene from './FlowScene.vue'
import { legible, OUTCOME_SAID, SESSION_SAID } from './grammar'
import { type Cam, cut, direct, film, heightFor, lay, still, through, type TurnG } from './stage'

const props = defineProps<{
  /** The scene to play, by its key in SCENES. */
  flow?: string
  /** Several of them, as a comma-separated list, with a strip to pick between. */
  pick?: string
}>()

/** Seconds a beat takes. */
const BEAT = 1.9

const offered = computed(() =>
  (props.pick ?? props.flow ?? '')
    .split(',')
    .map((one) => one.trim())
    .filter((one) => one in SCENES),
)
const at = ref(0)
const key = computed(() => offered.value[at.value] ?? offered.value[0] ?? 'ralph_loop')
const layout = computed(() => lay(SCENES[key.value]))

const width = ref(800)
/** Whether it is the stage of a flow's own page, rather than a figure in someone else's: known
 *  from the page's own frontmatter, so the server draws it at the height it will keep. */
const { frontmatter } = useData()
const large = computed(() => String(frontmatter.value.pageClass ?? '').split(/\s+/).includes('flow-page'))
const view = computed(() => ({ w: width.value, h: heightFor(layout.value, width.value, large.value) }))
const keys = computed(() => direct(layout.value, view.value))

/** Whether it moves: never on the server, never under reduced motion. */
const motion = ref(false)
/** Under reduced motion, the moment the buttons stepped to, or null for the whole run. */
const manual = ref<number | null>(null)
const clock = reactive({ t: 0 })
const playing = ref(true)
const onScreen = ref(false)
const progress = ref(1)

/** Under reduced motion, a step shows its moment a little way in, and the finish once it has
 *  landed, so that what the step is for is on screen and nothing is caught half-drawn. */
const shown = (at: number) => {
  const L = layout.value
  if (!L.marks.includes(at)) return at
  return at >= L.firedAt ? L.firedAt + 1 : at + 0.3
}
const t = computed(() =>
  motion.value ? clock.t : manual.value === null ? layout.value.firedAt + 1 : shown(manual.value),
)
const mode = computed(() => (motion.value || manual.value !== null ? 'play' : 'still'))
/** The camera: filmed while it moves; under reduced motion the whole run, or a cut straight to
 *  the shot a step lands on. */
const cam = computed(() =>
  motion.value
    ? film(keys.value, clock.t)
    : manual.value === null
      ? still(layout.value, view.value)
      : cut(keys.value, manual.value + 0.01),
)

/* The whole run at rest, when it does not fit the screen at a size its words can be read. */
// Only once mounted: until then nobody knows yet whether the reader wants the motion, and the
// picture the server draws is the one most readers keep.
const mounted = ref(false)
const big = computed(() => mounted.value && mode.value === 'still' && legible(cam.value.zoom) < 1)
const PAD = 12
const bigView = computed(() => ({
  w: Math.ceil(layout.value.width + 2 * PAD),
  h: Math.ceil(layout.value.height + 2 * PAD),
}))
const bigCam = computed<Cam>(() => ({
  x: layout.value.width / 2,
  y: layout.value.height / 2,
  z: 0,
  zoom: 1,
  pitch: 0,
  yaw: 0,
  fan: 0,
  open: 1,
}))
const mapView = computed(() => ({
  w: width.value,
  h: Math.round(Math.min(96, Math.max(48, (width.value * layout.value.height) / layout.value.width))),
}))
const mapCam = computed(() => still(layout.value, mapView.value))
const scroller = ref<HTMLElement | null>(null)
const peek = reactive({ left: 0, width: 1 })
function looked() {
  const el = scroller.value
  if (!el) return
  peek.left = el.scrollLeft
  peek.width = el.clientWidth
}
/** Where the frame is, on the map: from a point of the frame to a point of the map and back. */
const toMap = (px: number) =>
  mapView.value.w / 2 + (bigCam.value.x + px - bigView.value.w / 2 - mapCam.value.x) * mapCam.value.zoom
const fromMap = (px: number) =>
  mapCam.value.x + (px - mapView.value.w / 2) / mapCam.value.zoom - bigCam.value.x + bigView.value.w / 2
const lens = computed(() => {
  const a = Math.max(0, toMap(peek.left))
  const b = Math.min(mapView.value.w, toMap(peek.left + peek.width))
  return { left: `${a}px`, width: `${Math.max(8, b - a)}px` }
})
let dragging = false
function aimAt(event: PointerEvent) {
  const el = scroller.value
  const map = event.currentTarget as HTMLElement
  if (!el) return
  const x = event.clientX - map.getBoundingClientRect().left
  el.scrollLeft = fromMap(x) - el.clientWidth / 2
  looked()
}
function press(event: PointerEvent) {
  dragging = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  aimAt(event)
}
function drag(event: PointerEvent) {
  if (dragging) aimAt(event)
}
function release() {
  dragging = false
}
watch(big, (on) => {
  if (on) void nextTick(looked)
})

let tl: gsap.core.Timeline | null = null
let stepping: gsap.core.Tween | null = null

function build() {
  tl?.kill()
  stepping?.kill()
  const L = layout.value
  clock.t = L.start
  tl = gsap.timeline({
    repeat: -1,
    paused: true,
    onUpdate: () => {
      progress.value = tl!.progress()
    },
  })
  tl.fromTo(clock, { t: L.start }, { t: L.end, duration: (L.end - L.start) * BEAT, ease: 'none' })
  apply()
}

function apply() {
  if (!tl) return
  if (playing.value && onScreen.value) tl.play()
  else tl.pause()
}

function toggle() {
  stepping?.kill()
  playing.value = !playing.value
  apply()
}

function restart() {
  if (!motion.value) {
    manual.value = null
    progress.value = 1
    return
  }
  stepping?.kill()
  playing.value = true
  tl?.restart()
  apply()
}

/** The moment before or after now: the start of a turn, the loop, the finish. */
function go(dir: 1 | -1) {
  const L = layout.value
  const marks = L.marks
  const now = motion.value ? clock.t : manual.value ?? L.firedAt + 1
  const next =
    dir > 0
      ? marks.find((m) => m > now + 0.02) ?? marks[0]
      : [...marks].reverse().find((m) => m < now - 0.05) ?? marks[marks.length - 1]
  if (!motion.value) {
    manual.value = next
    progress.value = (next - L.start) / (L.end - L.start)
    return
  }
  playing.value = false
  stepping?.kill()
  tl?.pause()
  stepping = tl?.tweenTo((next - L.start) * BEAT, { duration: 1, ease: 'sine.inOut' }) ?? null
}

function scrub(event: Event) {
  const v = Number((event.target as HTMLInputElement).value) / 1000
  const L = layout.value
  progress.value = v
  if (!motion.value) {
    manual.value = L.start + v * (L.end - L.start)
    return
  }
  playing.value = false
  stepping?.kill()
  tl?.pause()
  tl?.progress(v)
}

watch(key, () => {
  manual.value = null
  progress.value = 1
  if (motion.value) build()
})

/* What is happening now, in words: the line under the picture. */
const nameOf = (g: TurnG) => g.lane.role.name
/** What is happening at a moment of the run, in a line. */
function sayAt(at: number): string {
  const L = layout.value
  if (at < 0) return `${titleOf(L.scene.of)}: ${L.scene.roles.length === 1 ? 'one lane' : `${L.scene.roles.length} lanes`}.`
  if (at >= L.firedAt) {
    const end = L.scene.ends[0]
    return `It ends: ${end.said}${end.is === 'budget' ? '' : ` — ${OUTCOME_SAID[end.is]}`}.`
  }
  const set = L.turns.filter((g) => g.t0 <= at && at < g.t1)
  if (set.length > 1) return `${set.length} turns at once: ${set.map(nameOf).join(', ')}.`
  if (set.length === 1) {
    const g = set[0]
    // A turn that says what it is doing says that, a moment at a time, once it has started.
    const doing = g.turn.doing ?? []
    const u = through(g, at)
    if (doing.length && u >= 0.12) {
      const k = Math.min(doing.length - 1, Math.floor(((u - 0.12) / 0.88) * doing.length))
      return `${nameOf(g)} — ${doing[k]}`
    }
    const calls = g.turn.calls ? `, running ${g.turn.calls}` : ''
    return `${nameOf(g)} — ${g.turn.label}: ${SESSION_SAID[g.turn.session]}${calls}.`
  }
  if (L.loop?.plays && at >= L.loop.t0 && at < L.loop.t1) return `And again: ${L.loop.said}.`
  if (L.split && at >= L.split.t0 && at < L.split.t1) return `A level down: ${L.split.said}.`
  const flying = L.passes.find((p) => p.t0 <= at && at < p.t1)
  if (flying?.said) return `Handed on ${flying.via === 'tree' ? 'in the tree' : 'as words'}: ${flying.said}.`
  const done = L.turns.filter((g) => g.t1 <= at).at(-1)
  if (done?.verdict) return `${nameOf(done)} — ${done.verdict === 'pass' ? 'it passes' : 'it sends the work back'}.`
  return done ? `${nameOf(done)} — ${done.turn.label}: done.` : '…'
}
const now = computed(() => {
  if (mode.value === 'still')
    return big.value
      ? 'The whole run, at rest: scroll along it, or tap the map above it. Step through it with the buttons, or drag the bar.'
      : 'The whole run, at rest. Step through it with the buttons, or drag the bar.'
  return sayAt(t.value)
})

/** Letters a beat the line types at: a line of the usual length is whole in under a beat. */
const TYPE = 120
/** The moments the line changes, found once a run by reading it along at a fine step. */
const changes = computed(() => {
  const L = layout.value
  const out: number[] = []
  const STEP = 0.01
  let last = ''
  for (let at = L.start; at <= L.end; at += STEP) {
    const line = sayAt(at)
    if (line !== last) out.push(at)
    last = line
  }
  return out
})
/** How much of the line is typed by now: all of it unless the run is playing; while it plays,
 *  as much as has had time since the line last changed, so that it too is a function of `t`. */
const typed = computed(() => {
  const line = now.value
  if (!motion.value || !playing.value || mode.value === 'still') return line.length
  const at = t.value
  const all = changes.value
  let lo = 0
  let hi = all.length - 1
  // The last change at or before now.
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (all[mid] <= at) lo = mid
    else hi = mid - 1
  }
  const since = all.length && all[lo] <= at ? at - all[lo] : 0
  return Math.min(line.length, Math.floor(since * TYPE))
})

/** The run as a list, for a screen reader: everyone else has the line under the picture. */
const words = computed(() =>
  layout.value.turns.map((g) => {
    const passes = (g.turn.pass ?? [])
      .filter((p) => p.said)
      .map((p) => {
        const to = p.to === 'end' ? 'the finish' : layout.value.turns.find((o) => o.turn.id === p.to)?.lane.role.name
        return `hands ${to} ${p.via === 'tree' ? 'in the tree' : 'as words'}: ${p.said}`
      })
    return [
      `${nameOf(g)} — ${g.turn.label}`,
      SESSION_SAID[g.turn.session],
      ...(g.turn.calls ? [`runs ${g.turn.calls}`] : []),
      ...passes,
    ].join('; ')
  }),
)

const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
let seen: IntersectionObserver | undefined
let sized: ResizeObserver | undefined
let frame = 0
let unprobe: (() => void) | undefined

onMounted(() => {
  const measure = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const w = Math.round(stage.value?.clientWidth ?? 800)
      if (w > 0 && Math.abs(w - width.value) > 1) width.value = w
      looked()
    })
  }
  measure()
  sized = new ResizeObserver(measure)
  if (stage.value) sized.observe(stage.value)

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    mounted.value = true
    return
  }
  motion.value = true
  mounted.value = true
  seen = new IntersectionObserver(
    (entries) => {
      onScreen.value = entries[0].isIntersecting
      apply()
    },
    { rootMargin: '80px' },
  )
  if (root.value) seen.observe(root.value)
  build()
  unprobe = probe({
    root: () => root.value,
    duration: () => tl?.duration() ?? 0,
    // Where a step lands, and the finish.
    settled: () => {
      const L = layout.value
      return [...L.marks.map((m) => (m - L.start) * BEAT), (L.end - L.start) * BEAT]
    },
    // The scene is a function of `clock.t` alone: the timeline moves it, the page follows.
    // It is paused there, as a reader's pause would leave it: the line under it whole.
    seek: async (time) => {
      playing.value = false
      stepping?.kill()
      tl?.pause()
      tl?.time(time, false)
      await nextTick()
    },
  })
})

onUnmounted(() => {
  unprobe?.()
  cancelAnimationFrame(frame)
  seen?.disconnect()
  sized?.disconnect()
  stepping?.kill()
  tl?.kill()
})
</script>

<template>
  <div ref="root" class="hmz-flow-player flow-panel flow-ui">
    <div class="bar">
      <div v-if="offered.length > 1" class="tabs" role="group" aria-label="which flow">
        <button
          v-for="(one, i) in offered"
          :key="one"
          type="button"
          :class="{ on: i === at }"
          :aria-pressed="i === at"
          @click="at = i"
        >
          {{ titleOf(SCENES[one].of) }}
        </button>
      </div>
      <span v-else class="only">{{ titleOf(layout.scene.of) }}</span>
      <code class="id">{{ layout.scene.of }}</code>
      <span class="sim" title="drawn from the flow's code, not recorded from a run">simulated</span>
    </div>

    <div
      ref="stage"
      class="stage"
      :role="big ? 'group' : 'img'"
      :aria-label="`A simulated run of ${titleOf(layout.scene.of)}. ${layout.scene.caption}`"
    >
      <template v-if="big">
        <div class="map" aria-hidden="true" @pointerdown="press" @pointermove="drag" @pointerup="release" @pointercancel="release">
          <FlowScene :lay="layout" :view="mapView" :cam="mapCam" :t="t" mode="still" bare />
          <span class="seen" :style="lens" />
        </div>
        <div ref="scroller" class="scroller" tabindex="0" role="region" aria-label="the whole run, at full size" @scroll="looked">
          <FlowScene :lay="layout" :view="bigView" :cam="bigCam" :t="t" mode="still" />
        </div>
      </template>
      <FlowScene v-else :lay="layout" :view="view" :cam="cam" :t="t" :mode="mode" :fades="motion && playing" />
    </div>

    <div class="deck">
      <div class="buttons">
        <button type="button" class="ctl" aria-label="from the start" title="from the start" @click="restart">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8a4.5 4.5 0 1 0 1.4-3.3M4.6 1.8v3.1h3.1" /></svg>
        </button>
        <button type="button" class="ctl" aria-label="the moment before" title="the moment before" @click="go(-1)">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3v10M13 3 6.5 8l6.5 5z" class="solid" /></svg>
        </button>
        <button
          v-if="motion"
          type="button"
          class="ctl main"
          :aria-label="playing ? 'pause' : 'play'"
          :title="playing ? 'pause' : 'play'"
          @click="toggle"
        >
          <svg v-if="playing" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10M11 3v10" /></svg>
          <svg v-else viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z" class="solid" /></svg>
        </button>
        <button type="button" class="ctl" aria-label="the moment after" title="the moment after" @click="go(1)">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12 3v10M3 3l6.5 5L3 13z" class="solid" /></svg>
        </button>
      </div>
      <input
        class="scrub"
        type="range"
        min="0"
        max="1000"
        step="1"
        :value="Math.round(progress * 1000)"
        aria-label="where in the run"
        @input="scrub"
      />
    </div>

    <p class="now" :aria-live="motion && playing ? 'off' : 'polite'">
      <span class="sr-only">{{ now }}</span>
      <span aria-hidden="true"
        >{{ now.slice(0, typed) }}<span v-if="typed < now.length" class="caret" /><span class="ghost">{{
          now.slice(typed)
        }}</span></span
      >
    </p>
    <p class="caption">{{ layout.scene.caption }}</p>
    <details class="words sr-only" open>
      <summary>The run, turn by turn</summary>
      <ol>
        <li v-for="(line, n) in words" :key="n">{{ line }}</li>
      </ol>
      <p v-if="layout.scene.loop">Then round again: {{ layout.scene.loop.said }}.</p>
      <p>
        It ends when
        <template v-for="(end, n) in layout.scene.ends" :key="n">
          {{ n === 0 ? '' : n === layout.scene.ends.length - 1 ? ', or ' : ', ' }}{{ end.said }}</template
        >.
      </p>
    </details>
  </div>
</template>

<style scoped>
/* Square-cornered and flat, as the poster around it: a ruled bar on top with the flow's name,
   the picture, and a deck of controls set like a type case. The one accent is the accent: the
   playing control, the playhead's lens on the map, the scrubber. */
.bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 14px;
  border-bottom: 1px solid var(--flow-panel-edge);
  background: var(--flow-card);
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tabs button {
  padding: 4px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 2px;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 11.5px;
  cursor: pointer;
  transition: color 0.3s, border-color 0.3s, background 0.3s;
}

.tabs button:hover {
  color: var(--vp-c-text-1);
  border-color: var(--vp-c-text-1);
}

.tabs button.on {
  border-color: var(--flow-ink);
  background: var(--flow-ink);
  color: var(--flow-card);
  font-weight: 600;
}

.only {
  position: relative;
  padding-left: 14px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

/* The id of the flow on show, as code: quieter than its name, since it is there to be copied. */
.id {
  padding: 0;
  background: none;
  font-size: 11.5px;
  color: var(--vp-c-text-2);
}

/* The flow's name is marked with the poster's accent square, the one solid colour in the bar. */
.only::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  width: 8px;
  height: 8px;
  margin-top: -4px;
  background: var(--flow-mark);
}

.sim {
  margin-left: auto;
  padding: 2px 8px;
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-3);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}

.stage {
  position: relative;
  overflow: hidden;
  background: var(--flow-panel);
}

.stage :deep(svg) {
  display: block;
  width: 100%;
  height: auto;
}

/* The whole run at full size, and the map of it. */
.map {
  position: relative;
  border-bottom: 1px solid var(--flow-panel-edge);
  cursor: pointer;
  touch-action: none;
}

.map .seen {
  position: absolute;
  top: 3px;
  bottom: 3px;
  border: 1.5px solid var(--flow-accent);
  background: color-mix(in srgb, var(--flow-accent) 8%, transparent);
  pointer-events: none;
}

.scroller {
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
}

.scroller:focus-visible {
  outline: 2px solid var(--flow-accent);
  outline-offset: -2px;
}

.scroller :deep(svg) {
  width: auto;
  max-width: none;
}

.deck {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 14px;
  border-top: 1px solid var(--flow-panel-edge);
  background: var(--flow-card);
}

.buttons {
  display: flex;
  gap: 4px;
}

.ctl {
  display: grid;
  place-items: center;
  width: 32px;
  height: 30px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 2px;
  background: transparent;
  color: var(--vp-c-text-2);
  cursor: pointer;
  transition: color 0.3s, border-color 0.3s, background 0.3s;
}

.ctl.main {
  width: 38px;
  border-color: var(--flow-accent);
  background: var(--flow-accent);
  color: var(--flow-card);
}

.ctl:not(.main):hover {
  color: var(--vp-c-text-1);
  border-color: var(--vp-c-text-1);
}

.ctl.main:hover {
  background: color-mix(in srgb, var(--flow-accent) 85%, var(--flow-ink));
}

.ctl:focus-visible,
.tabs button:focus-visible {
  outline: 2px solid var(--flow-accent);
  outline-offset: 2px;
}

.ctl svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: square;
  stroke-linejoin: miter;
}

.ctl svg .solid {
  fill: currentColor;
}

.scrub {
  flex: 1;
  min-width: 0;
  accent-color: var(--flow-accent);
  cursor: pointer;
}

.now {
  margin: 0;
  padding: 10px 16px 0;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  line-height: 1.55;
  color: var(--vp-c-text-1);
  min-height: 30px;
}

.caption {
  margin: 0;
  padding: 4px 16px 10px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

/* The line types itself out: what is still to come keeps its room, unseen, so the line never
   reflows as it grows, and a caret stands where the typing is. */
.now .ghost {
  visibility: hidden;
}

.now .caret {
  display: inline-block;
  width: 0.55em;
  height: 1.05em;
  margin: 0 1px -0.18em 0;
  background: var(--flow-accent);
}

/* For a screen reader alone: the line as a whole, and the run as a list. */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
