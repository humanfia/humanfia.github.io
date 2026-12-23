<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { onFirstSight } from './motion'

const steps = [
  {
    name: 'Parallelism',
    title: 'Split a task. Join the work.',
    detail: 'Start independent agents together. Wait for their answers, then use Python to decide which branch to take next.',
    example: 'Humanize Proof Agents splits a proof into smaller lemmas.',
    source: 'https://github.com/humanfia/papers/blob/main/humanize-proof-agents.pdf',
  },
  {
    name: 'Environments',
    title: 'Choose where each agent runs.',
    detail: 'Keep changes in separate worktrees, run a test in a container or send work to another machine over SSH.',
    example: 'HMA lets two agents take turns in a shared workspace.',
    source: 'https://github.com/humanfia/hma',
  },
  {
    name: 'Budgets',
    title: 'Give each branch a limit.',
    detail: 'Set a ceiling on time, cost or tokens for the whole run. Give a subflow its own smaller budget within that limit.',
    example: 'QDA explores different recipes for quantizing a model.',
    source: 'https://github.com/humanfia/qda',
  },
  {
    name: 'Recovery',
    title: 'Resume from a checkpoint.',
    detail: 'When a step fails, return to a saved checkpoint. Keep the work that succeeded and try a different path from there.',
    example: 'Flame-Chase passes work between sessions through a shared repository.',
    source: 'https://github.com/humanfia/flame-chase',
  },
]
const selected = ref(0)
function selectBoundary(event: KeyboardEvent) {
  if (event.key !== 'Home' && event.key !== 'End') return
  event.preventDefault()
  const options = (event.currentTarget as HTMLFieldSetElement).querySelectorAll('input')
  selected.value = event.key === 'Home' ? 0 : options.length - 1
  options[selected.value].focus()
}

const panel = ref<HTMLElement | null>(null)
const play = ref(false)
onFirstSight(panel, () => play.value = true, .15)

const install = 'uv tool install hmz'
const feedback = ref('Copy install')
let reset: ReturnType<typeof setTimeout>
async function copy() {
  try {
    await navigator.clipboard.writeText(install)
    feedback.value = 'Copied'
  } catch {
    feedback.value = 'Select to copy'
  }
  clearTimeout(reset)
  reset = setTimeout(() => feedback.value = 'Copy install', 2000)
}
onBeforeUnmount(() => clearTimeout(reset))
</script>

<template>
  <section class="h-section" aria-labelledby="runtime-title">
    <div class="h-wrap">
      <header>
        <div>
          <p class="h-kicker">Flows as programs</p>
          <h2 id="runtime-title" class="h-h2">Humanize</h2>
        </div>
        <p class="h-lead">Call coding agents like functions. The agents decide how to do each job. Your Python program decides what happens next.</p>
      </header>
      <fieldset @keydown="selectBoundary">
        <legend class="visually-hidden">Explore the Humanize runtime</legend>
        <label v-for="(step, i) in steps" :key="step.name" :class="{ current: selected === i }">
          <input v-model="selected" type="radio" name="mechanism" :value="i" class="visually-hidden" />
          <span aria-hidden="true">0{{ i + 1 }}</span> {{ step.name }}
        </label>
      </fieldset>
      <div ref="panel" class="panel" :class="{ play }">
        <svg :key="selected" viewBox="0 0 520 270" aria-hidden="true">
          <g v-if="selected === 0">
            <g v-for="(name, i) in ['Build', 'Test', 'Review']" :key="name" :style="{ '--i': i }">
              <path class="trace" :d="`M50 135 H100 L160 ${55 + i*80} H360 L420 135 H470`" />
              <rect class="node" x="182" :y="30 + i*80" width="156" height="50" />
              <text class="job-label" x="260" :y="62 + i*80">{{ name }}</text>
              <circle class="pulse" r="7" cx="360" :cy="55 + i*80" />
            </g>
            <circle cx="50" cy="135" r="15" />
            <circle class="pulse" cx="470" cy="135" r="15" />
          </g>
          <g v-else-if="selected === 1">
            <path class="trace" d="M98 135H422" />
            <g v-for="(name, i) in ['Local', 'Container', 'SSH']" :key="name"
              :transform="`translate(${98+i*162} 130)`" :style="{ '--i': i }">
              <g class="lift">
                <path class="node" d="M-65 0 0 -32 65 0V22L0 54 -65 22Z" />
                <path class="edge" d="M-65 0 0 32 65 0 M0 32V54" />
                <path class="sheet" d="M-65 -24 0 -56 65 -24 0 8Z" />
                <circle class="pulse" cy="-40" r="15" />
              </g>
              <text y="98">{{ name }}</text>
            </g>
          </g>
          <g v-else-if="selected === 2">
            <text x="260" y="37">Parent budget</text>
            <path class="trace" d="M260 90V130H140V165 M260 130H380V165" />
            <g v-for="(x, i) in [260, 140, 380]" :key="x" :transform="`translate(${x} ${i ? 188 : 79})`" :style="{ '--i': i }">
              <rect class="node" :x="i ? -98 : -210" y="-22" :width="i ? 196 : 420" height="44" />
              <rect class="meter" :x="i ? -89 : -201" y="-13" :width="[402, 161, 88][i]" height="26" />
              <text v-if="i" y="54">Subflow {{ i }}</text>
            </g>
          </g>
          <g v-else>
            <path class="trace" d="M50 135H202L286 62H453" stroke-dasharray="8 6" />
            <path class="trace resume" d="M50 135H202L286 208H453" />
            <circle cx="50" cy="135" r="12" />
            <rect class="node" x="188" y="121" width="28" height="28" />
            <text x="165" y="96">Checkpoint</text>
            <text x="373" y="40">Failed</text>
            <path class="trace" d="M442 51L464 73M464 51L442 73" />
            <text x="373" y="247">Resumed</text>
            <circle class="pulse" cx="453" cy="208" r="14" />
          </g>
        </svg>
        <div class="details" aria-live="polite" aria-atomic="true">
          <div v-for="(step, i) in steps" :key="step.name" class="detail" :class="{ current: selected === i }">
            <h3>{{ step.title }}</h3>
            <p>{{ step.detail }}</p>
            <a :href="step.source">{{ step.example }} <span class="h-external" aria-hidden="true" /></a>
          </div>
        </div>
      </div>
      <div class="start">
        <div class="command">
          <code>{{ install }}</code>
          <button type="button" aria-live="polite" @click="copy">{{ feedback }}</button>
        </div>
        <a class="h-link" href="https://github.com/humanfia/papers/blob/main/humanize-paper-v2.pdf">Read the paper <span class="h-external" aria-hidden="true" /></a>
        <a class="h-link" href="https://humanfia.ai/flowverse/">Browse Flowverse →</a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.h-section {
  padding-bottom: clamp(44px, 5vw, 80px);
}
header, .panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4vw;
  align-items: center;
}
header .h-lead {
  margin: 0;
}
fieldset {
  margin: 46px 0 0;
  padding: 0;
  border: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  clip-path: inset(50%);
}
label {
  padding: 18px 10px;
  border-bottom: 3px solid var(--h-line);
  cursor: pointer;
  font-weight: 600;
  font-size: clamp(16px, 1.6vw, 22px);
  color: var(--h-ink-2);
}
label span {
  font: 500 .8em var(--vp-font-family-mono);
  margin-right: .5em;
}
label:focus-within {
  outline: 2px solid var(--h-accent);
  outline-offset: -2px;
}
label:hover, label.current {
  color: var(--h-ink);
  border-color: var(--h-green);
  background: var(--h-bg-alt);
}
.panel {
  padding: clamp(24px, 4vw, 60px);
  background: var(--h-bg-alt);
}
svg {
  width: 100%;
  fill: currentColor;
  font: 600 20px var(--vp-font-family-mono);
  text-anchor: middle;
}
.trace, .edge {
  stroke: currentColor;
  stroke-width: 3;
  fill: none;
}
.edge, .sheet {
  stroke: var(--hf-cyan);
  stroke-width: 3;
}
.sheet {
  fill: var(--h-bg);
}
.node {
  fill: var(--h-ink);
}
.job-label {
  fill: var(--h-bg);
}
.pulse, .meter {
  fill: var(--h-green);
  transform-box: fill-box;
}
.pulse {
  transform-origin: center;
}
.resume {
  stroke: var(--h-green);
  stroke-width: 5;
}
@media (prefers-reduced-motion: no-preference) {
  .play .current h3 {
    animation: enter .24s var(--h-ease);
  }
  .play .pulse, .play .meter, .play .lift {
    animation: expand .65s var(--h-ease) calc(var(--i, 0) * .13s) backwards;
  }
  .play .lift {
    animation-name: lift;
  }
  .play .meter {
    animation-name: fill;
  }
  .play .resume {
    stroke-dasharray: 460;
    animation: recover 1.35s ease-in-out;
  }
}
@keyframes enter {
  from { transform: translateY(5px); opacity: .6; }
}
@keyframes expand {
  from { transform: scale(0); }
  60% { transform: scale(1.4); }
}
@keyframes fill {
  from { transform: scaleX(0); }
}
@keyframes lift {
  from { transform: translateY(30px); opacity: .2; }
}
@keyframes recover {
  from { stroke-dashoffset: 460; }
}
/* Let the tallest step size the row, but only expose the selected step and its link. */
.details {
  display: grid;
}
.detail {
  grid-area: 1 / 1;
}
.detail:not(.current) {
  visibility: hidden;
}
h3 {
  font-size: clamp(26px, 2.5vw, 38px);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -.03em;
}
.detail p {
  color: var(--h-ink-2);
  font-size: clamp(17px, 1.35vw, 21px);
  line-height: 1.5;
  margin: 16px 0;
}
.detail a {
  font-weight: 550;
  color: var(--h-accent);
}
.detail a:hover {
  text-decoration: underline;
}
.start, .command {
  display: flex;
  align-items: center;
  gap: 22px;
  flex-wrap: wrap;
  margin-top: 24px;
}
.command {
  background: var(--hf-ink-k);
  color: var(--hf-paper-light);
  padding: 8px 10px 8px 20px;
  margin: 0 auto 0 0;
  justify-content: space-between;
}
code {
  user-select: all;
}
code::before {
  content: '$ ';
  color: var(--h-green);
}
button {
  min-width: 102px;
  border: 1px solid var(--hf-paper-3);
  padding: 9px;
  font-size: 14px;
}
button:hover {
  border-color: var(--h-green);
}
@media (max-width: 800px) {
  header, .panel {
    grid-template-columns: 1fr;
    gap: 22px;
  }
  fieldset {
    grid-template-columns: repeat(2, 1fr);
    margin-top: 24px;
  }
  label {
    font-size: 15px;
    padding: 12px 4px;
  }
  .panel {
    padding: 16px 16px 28px;
  }
  svg {
    max-height: 240px;
  }
  .start, .command {
    gap: 12px;
    justify-content: space-between;
  }
  .command {
    width: 100%;
    font-size: 14px;
    padding-left: 10px;
  }
}
@media (max-width: 380px) {
  label span {
    display: none;
  }
}
</style>
