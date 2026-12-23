<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { DOT } from './logo'
import { createFilm, markPoints } from './film'

const lanes = ['BUILD', 'TEST', 'REVIEW']
const machines = [
  [-228, -78], [-114, -135], [0, -192], [114, -135], [228, -78],
  [-114, -24], [114, 24], [-228, 78], [-114, 135], [0, 192], [114, 135], [228, 78],
]

const root = ref<HTMLElement>()
const paused = ref(false)
const reduced = ref(true)
const phase = ref('One flow')
let film: ReturnType<typeof createFilm> | undefined
let observer: IntersectionObserver
let media: MediaQueryList
let visible = false

function sync() {
  reduced.value = media.matches
  if (reduced.value) {
    film?.revert()
    film = undefined
    phase.value = 'One flow'
    return
  }
  film ??= createFilm(root.value!, title => phase.value = title)
  film.paused(paused.value || !visible || document.hidden)
}

onMounted(() => {
  media = matchMedia('(prefers-reduced-motion: reduce)')
  media.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  observer.observe(root.value!)
})
onBeforeUnmount(() => {
  observer.disconnect()
  media.removeEventListener('change', sync)
  document.removeEventListener('visibilitychange', sync)
  film?.kill()
})
</script>

<template>
  <figure ref="root" class="film">
    <svg viewBox="0 0 660 530" fill="currentColor" aria-hidden="true">
      <defs>
        <pattern id="print-dots" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.15" />
        </pattern>
        <pattern id="print-lines" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
          <path d="M0 0V6" stroke="currentColor" stroke-width="2" />
        </pattern>
        <g id="worker">
          <path d="M-44 0 0 -22 44 0V15L0 37 -44 15Z" stroke="var(--h-bg)" stroke-width="2" />
          <path d="M-44 0 0 -22 44 0 0 22Z" fill="var(--h-bg)" stroke="currentColor" stroke-width="2" />
          <path d="M0 22V36 M7 25L36 10" stroke="var(--hf-cyan)" stroke-width="3" />
          <circle r="10" cy="-5" fill="var(--h-green)" />
        </g>
      </defs>

      <!-- The registration marks stay put while the camera changes scale. -->
      <circle cx="330" cy="265" r="216" fill="var(--hf-cyan)" opacity=".105" />
      <g fill="none" stroke="currentColor">
        <circle cx="330" cy="265" r="242" opacity=".27" />
        <circle class="dial" cx="330" cy="265" r="237" stroke-dasharray="1 11.41" stroke-width="7" opacity=".5" />
        <path d="M28 265H632M330 2V528" stroke-dasharray="3 6" opacity=".28" />
        <path d="M54 71h18m-9 -9v18M588 71h18m-9 -9v18M54 459h18m-9 -9v18M588 459h18m-9 -9v18" stroke-width="1.5" />
      </g>
      <g class="guides">
        <circle cx="213" cy="150" r="113" fill="url(#print-dots)" opacity=".53" />
        <path d="M26 302 634 99M26 365 634 162M192 24V475M480 52V502M126 96H534M126 420H534"
          fill="none" stroke="currentColor" opacity=".38" />
        <path d="M57 337 609 153" stroke="var(--hf-cyan)" stroke-width="14" />
        <path d="M100 410 600 243" stroke="currentColor" stroke-width="3" />
        <path d="M115 420H192V443H115Z M480 420H552V443H480Z" fill="url(#print-lines)" />
        <path d="M473 338 588 300V367L473 405Z" fill="url(#print-lines)" />
        <path d="M178 96h28M192 82v28M466 420h28M480 406v28" stroke="currentColor" stroke-width="2" />
        <circle class="orbit" cx="444" cy="132" r="53" stroke="var(--h-green)" fill="none" stroke-width="2" />
        <circle cx="98" cy="324" r="9" />
        <circle cx="574" cy="252" r="12" fill="var(--h-green)" />
      </g>

      <g transform="translate(330 265)">
        <g class="network" opacity="0">
          <path d="M-228 -78 0 -192 228 -78V78L0 192 -228 78Z M-228 -78 114 135 M-114 -135 228 78 M-228 78 114 -135 M-114 135 228 -78 M-228 -78V78 M0 -192V192"
            fill="none" stroke="currentColor" stroke-width="2" />
          <g v-for="([x,y], i) in machines" :key="i" :transform="`translate(${x} ${y})`">
            <use href="#worker" class="machine" />
          </g>
        </g>
        <g class="camera" transform="translate(0 0) scale(1)">
          <g v-for="(lane, i) in lanes" :key="lane">
            <polygon class="edge" fill="var(--hf-cyan)" opacity="0" points="0,0 0,0 0,0 0,0 0,0 0,0" />
            <polygon class="plane" :points="markPoints[i]" />
            <g class="surface" opacity="0" :transform="`matrix(1 -0.3333 0 1 0 ${(i-1)*94})`">
              <path d="M-98 0H184" stroke="var(--h-bg)" stroke-width="2" stroke-dasharray="6 6" />
              <path d="M168 -9 180 0 168 9" fill="none" stroke="var(--h-bg)" stroke-width="3" />
              <text x="-192" y="7" fill="var(--h-bg)" font-size="21" font-weight="700">{{ lane }}</text>
              <circle class="job" r="18" cx="-90" fill="var(--h-green)" />
            </g>
          </g>
          <circle class="signal" :cx="DOT.cx*3-138" :cy="DOT.cy*3-169" :r="DOT.r*3" fill="var(--h-green)" />
        </g>
      </g>
    </svg>
    <figcaption :style="{ visibility: reduced ? 'hidden' : 'visible' }">
      <button type="button" :aria-label="paused ? 'Play animation' : 'Pause animation'" @click="paused = !paused; sync()">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path :d="paused ? 'M3 1 15 8 3 15Z' : 'M3 2H6V14H3Z M10 2H13V14H10Z'" />
        </svg>
      </button>
      <span class="timeline"><i /></span>
      <span>{{ phase }}</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.film {
  margin: 0;
  width: 100%;
  position: relative;
  font-family: var(--vp-font-family-mono);
}
.film > svg {
  width: 100%;
  display: block;
  max-height: 66svh;
}
figcaption {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 8px;
  font: 600 11px/1.3 var(--vp-font-family-mono);
  text-transform: uppercase;
  letter-spacing: .09em;
}
figcaption span:last-child {
  width: 16ch;
}
button {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 1px solid var(--h-line);
}
button:hover {
  background: var(--h-ink);
  color: var(--h-bg);
}
.timeline {
  width: 28%;
  height: 3px;
  background: var(--h-line);
}
.timeline i {
  display: block;
  height: 100%;
  background: var(--h-green);
  transform-origin: left;
  transform: scaleX(0);
}
@media (max-width: 800px) {
  .film > svg {
    max-height: min(40svh, 400px);
  }
}
@media (max-height: 690px) and (max-width: 480px) {
  .film > svg {
    max-height: max(150px, 29svh);
  }
  figcaption {
    margin-top: 0;
  }
}
@media (max-height: 600px) and (max-width: 480px) {
  .film > svg {
    max-height: max(140px, 25svh);
  }
}
@media (prefers-reduced-motion: reduce) {
  figcaption {
    display: none;
  }
}
</style>
