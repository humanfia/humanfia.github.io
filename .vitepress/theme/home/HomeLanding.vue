<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData } from 'vitepress'
import HomeNews from './HomeNews.vue'
import { HeroScene, StackField, fitScene } from './fields'
import HomeVision from './HomeVision.vue'
import ManifestoScene from './ManifestoScene.vue'
import {
  clamp,
  onFirstSight,
  prefersReducedMotion,
  span,
  useScrollProgress,
  vReveal,
} from './motion'

const { isDark } = useData()
const motion = ref(false)

const GITHUB = 'https://github.com/humanfia'
const REPO = 'https://github.com/humanfia/humanize'
const DOCS = '/humanize/'

// ------------------------------------------------------------------------------------ hero

const heroEl = ref<HTMLElement | null>(null)
const heroSvg = ref<SVGSVGElement | null>(null)
const heroArt = ref<HTMLElement | null>(null)
// How far the hero has scrolled off the top, 0..1: one screen of ordinary scrolling, not a pin.
const heroP = useScrollProgress(heroEl, (box) => clamp(-box.top / box.height))
let hero: HeroScene | null = null

const heroCopy = computed(() => {
  if (!motion.value) return {}
  const out = span(heroP.value, 0.05, 0.6)
  return { opacity: 1 - out, transform: `translate3d(0, ${-out * 60}px, 0)` }
})
const cueOpacity = computed(() => 1 - span(heroP.value, 0, 0.06))

/** Where the H stands at rest, read off the layout every frame: the copy decides how much room
 *  the art column has, and the whole construction -- not just the H -- is fitted into it. */
function heroAnchor() {
  const art = heroArt.value!.getBoundingClientRect()
  const stage = heroSvg.value!.getBoundingClientRect()
  const left = art.left - stage.left
  // Beside the copy, the art may use the page's right margin too, up to a gutter from the edge:
  // the construction is the loudest thing on the page and should not be boxed in by the grid.
  const wide = stage.width > 900
  const width = wide ? stage.width - left - 24 : art.width
  return fitScene({ left, top: art.top - stage.top, width, height: art.height })
}

// ----------------------------------------------------------------------------------- stack

const STEPS = [
  {
    tag: 'Flows',
    title: 'Flows are open-source Python.',
    body: 'A flow is a directory of Python: which agents take turns, what each is asked, and when it stops. RLAR, Flame Chase, the Ralph loop and the rest are open source, to read, fork or improve on.',
    link: { text: 'Browse the flowverse', href: '/flowverse/' },
  },
  {
    tag: 'Runtime',
    title: 'Humanize runs the flows.',
    body: 'It opens and resumes sessions, keeps a budget in time, cost or tokens, puts the work in a worktree, a container or on another machine, and writes every turn down on one clock.',
    link: { text: 'Meet Humanize', href: '/humanize/' },
  },
  {
    tag: 'Agents',
    title: 'It drives thirteen coding-agent CLIs you already use.',
    body: 'claude, codex, dsh, agy, grok, kimi, qwen, pi, omp, opencode, mimo, mcode and cursor-agent. It holds a key only if you give it one: the runtime drives the tools you already pay for.',
    link: { text: 'Read the docs', href: DOCS },
  },
  {
    tag: 'Results',
    title: 'Flows are tested on problems with an outside grader.',
    body: 'Proofs checked by Lean, kernels timed on real hardware, models scored on public benchmarks and competitions. The grader is never ours, so a result does not rest on our own judgement.',
    link: { text: 'Read the news', href: '#news' },
  },
]
const stackEl = ref<HTMLElement | null>(null)
const stackCanvas = ref<HTMLCanvasElement | null>(null)
// The four paragraphs are equally tall and scroll like any others; the picture beside them is
// sticky. Progress is where the middle of the window is down the list, so layer k is the
// subject exactly when paragraph k is in the middle -- the picture follows the reading.
const stackP = useScrollProgress(stackEl, (box, vh) => clamp((vh / 2 - box.top) / box.height))
let stack: StackField | null = null
const focus = (k: number) => clamp(1 - Math.abs(stackP.value * STEPS.length - 0.5 - k) * 1.15)
/** The paragraph being read is at full strength, the others are set back. */
const stepOn = (k: number) => !motion.value || focus(k) > 0.4

// ---------------------------------------------------------------------------------- runtime

const AGENTS = ['claude', 'codex', 'dsh', 'agy', 'grok', 'kimi', 'qwen', 'pi', 'omp', 'opencode', 'mimo', 'mcode', 'cursor-agent']
const INSTALL = 'uv tool install hmz'
const TERMINAL = [
  { prompt: true, text: INSTALL },
  { prompt: true, text: 'hmz exec -f chat -a assistant=claude/claude-opus-5:high "What does this repository do?"' },
]
const termEl = ref<HTMLElement | null>(null)
const typed = ref(TERMINAL.map((l) => l.text))
const typing = ref(-1)
onFirstSight(termEl, async () => {
  if (!motion.value) return
  typed.value = TERMINAL.map(() => '')
  for (let i = 0; i < TERMINAL.length; i++) {
    typing.value = i
    const text = TERMINAL[i].text
    for (let k = 1; k <= text.length; k++) {
      typed.value[i] = text.slice(0, k)
      await new Promise((r) => setTimeout(r, k < 4 ? 70 : 18 + Math.random() * 22))
    }
    await new Promise((r) => setTimeout(r, 420))
  }
  typing.value = TERMINAL.length - 1
})

const copied = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(INSTALL)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {
    /* a browser that refuses clipboard access still shows the command to select by hand */
  }
}

const FEATURES = [
  { title: 'Time, cost and token budgets', body: 'Stop on time, cost or tokens, so a run meant to take a night does not take a week.' },
  { title: 'Every turn on one timeline', body: 'Every agent, sub-agent and tool call on a single timeline, opened as a Chrome trace.' },
  { title: 'Local, container or SSH', body: 'Locally, in a git worktree, in a container, or on another machine over SSH.' },
]

// --------------------------------------------------------------------------------- lifecycle

onMounted(() => {
  const still = prefersReducedMotion()
  motion.value = !still
  if (heroSvg.value) hero = new HeroScene(heroSvg.value, still, heroAnchor)
  if (stackCanvas.value) stack = new StackField(stackCanvas.value, still)
})

watch(heroP, (p) => {
  if (!hero) return
  hero.progress = p
  hero.update()
})
watch(stackP, (p) => {
  if (!stack) return
  stack.target = p
  stack.update()
})
// The hero is SVG whose fills are CSS variables, so it flips with the theme by itself; the
// stack is a canvas and has to be told to read the palette again.
watch(isDark, () => stack?.recolor())

onBeforeUnmount(() => {
  hero?.destroy()
  stack?.destroy()
})
</script>

<template>
  <div class="hf-home-root" :class="{ 'hf-motion': motion }">
    <!-- 1. The hero: the H is built from its pieces, and comes apart again as it leaves. -->
    <section ref="heroEl" class="h-hero" aria-labelledby="hero-title">
      <div class="h-hero-stage">
        <svg ref="heroSvg" class="h-hero-svg" aria-hidden="true" />
        <div class="h-hero-grid">
          <div class="h-hero-copy" :style="heroCopy">
            <p class="h-kicker h-load" style="--d: 0.1s">Open-source agent flows</p>
            <h1 id="hero-title" class="h-display h-load" style="--d: 0.25s">
              We build the flow around the agents.
            </h1>
            <p class="h-lead h-load" style="--d: 0.45s">
              Open-source flows that organise coding agents for long-horizon work, the runtime
              that runs them, and results checked by outside graders.
            </p>
            <div class="h-actions h-load" style="--d: 0.6s">
              <a class="h-btn h-btn-primary" href="/humanize/">Get started</a>
              <a class="h-btn h-btn-ghost" :href="GITHUB" target="_blank" rel="noreferrer">
                View on GitHub <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
          <div ref="heroArt" class="h-hero-art" aria-hidden="true" />
        </div>
        <div class="h-cue" :style="{ opacity: cueOpacity }" aria-hidden="true"><span /></div>
      </div>
    </section>

    <HomeVision />

    <!-- 2. The argument, as a picture: a model upgraded, the same flow round it, a better score. -->
    <ManifestoScene />

    <!-- 3. How it is put together: flows, runtime, agents, and the problems they are tested on. -->
    <section class="h-stack" aria-labelledby="stack-title">
      <div class="h-wrap">
        <header class="h-head" v-reveal>
          <h2 id="stack-title" class="h-h2">How it fits together</h2>
        </header>
      </div>
      <div class="h-stack-grid">
        <div class="h-stack-art">
          <canvas ref="stackCanvas" class="h-stack-canvas" aria-hidden="true" />
        </div>
        <div ref="stackEl" class="h-steps">
          <article v-for="(s, k) in STEPS" :key="s.tag" class="h-step" :class="{ on: stepOn(k) }">
            <p class="h-step-tag">{{ String(k + 1).padStart(2, '0') }} · {{ s.tag }}</p>
            <h3>{{ s.title }}</h3>
            <p>{{ s.body }}</p>
            <a class="h-link" :href="s.link.href">{{ s.link.text }} <span aria-hidden="true">›</span></a>
          </article>
        </div>
      </div>
    </section>


    <section class="h-section" aria-labelledby="start-title">
      <div class="h-wrap">
        <header class="h-head h-center" v-reveal>
          <h2 id="start-title" class="h-h2">Humanize</h2>
          <p class="h-lead">It drives the coding-agent CLIs you already use, through your existing logins, and holds no API key of its own.</p>
        </header>
      </div>
      <div class="h-marquee" aria-label="Supported agents">
        <div class="h-marquee-row">
          <span v-for="n in 2" :key="n" class="h-marquee-set" :aria-hidden="n === 2">
            <b v-for="a in AGENTS" :key="a">{{ a }}</b>
          </span>
        </div>
      </div>
      <div class="h-wrap">
        <div ref="termEl" class="h-term" v-reveal>
          <div class="h-term-bar">
            <i /><i /><i />
            <span>zsh</span>
            <button class="h-copy" type="button" @click="copy">{{ copied ? 'Copied' : 'Copy install' }}</button>
          </div>
          <pre><code><template v-for="(line, i) in TERMINAL" :key="i"><template v-if="!motion || typing < 0 || i <= typing"><span class="p">$ </span>{{ typed[i] }}<span v-if="typing === i" class="h-caret" /><template v-if="i < TERMINAL.length - 1">
</template></template></template></code></pre>
        </div>
        <div class="h-features">
          <div v-for="(f, i) in FEATURES" :key="f.title" class="h-feature" v-reveal="i * 100">
            <h3>{{ f.title }}</h3>
            <p>{{ f.body }}</p>
          </div>
        </div>
        <p class="h-center h-more" v-reveal>
          <a class="h-link" :href="DOCS">Read the documentation <span aria-hidden="true">›</span></a>
        </p>
      </div>
    </section>

    <HomeNews />

    <section class="h-section h-cta" aria-labelledby="cta-title">
      <div class="h-wrap h-center">
        <h2 id="cta-title" class="h-display h-gradient" v-reveal>The code and the results are public.</h2>
        <p class="h-lead" v-reveal="100">
          Explore the runtime on GitHub or start with a flow you can run and adapt.
        </p>
        <div class="h-actions h-center" v-reveal="200">
          <a class="h-btn h-btn-primary" :href="REPO" target="_blank" rel="noreferrer">Star Humanize on GitHub</a>
          <a class="h-btn h-btn-ghost" :href="DOCS" target="_blank" rel="noreferrer">Read the docs <span aria-hidden="true">↗</span></a>
        </div>
        <p class="h-small" v-reveal="300">
          <a :href="GITHUB">github.com/humanfia</a> · <a href="https://github.com/humanfia/flowverse">flowverse</a> ·
          <a href="/news/feed.rss">RSS</a>
        </p>
      </div>
    </section>
  </div>
</template>
