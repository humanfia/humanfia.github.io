<script setup lang="ts">
import { ref } from 'vue'
import { onFirstSight } from './motion'

const targets = [
  ['1', 'flow framework'],
  ['100T', 'model parameters'],
  ['1K', 'tokens per second'],
  ['1M', 'agents'],
  ['1M', 'environments and containers'],
  ['1M', 'minutes'],
]
const poster = ref<HTMLElement | null>(null)
const active = ref(false)
onFirstSight(poster, () => active.value = true, .1)
</script>

<template>
  <section ref="poster" class="vision" :class="{ active }" aria-labelledby="vision-title">
    <div class="h-wrap">
      <header>
        <h2 id="vision-title" class="h-kicker">Long-term targets</h2>
        <p>One flow for a problem too large for any single model.</p>
      </header>
      <ol>
        <li v-for="([value, label], i) in targets" :key="label" :style="{ '--i': i }">
          <b>{{ value }}</b>
          <span>{{ label }}</span>
        </li>
      </ol>
      <a href="/blog/2026-10-14-flow-science">What we can measure today <span aria-hidden="true">→</span></a>
    </div>
  </section>
</template>

<style scoped>
.vision {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  color: var(--hf-paper-light);
  background: var(--hf-ink-k);
  padding: clamp(48px, 7vw, 96px) 0;
}
.dark .vision {
  background: var(--hf-slate);
  border-block: 1px solid var(--h-line);
}
.vision::before, .vision::after {
  content: '';
  position: absolute;
  z-index: -1;
  top: 50%;
  right: -10%;
  width: 120%;
  height: clamp(32px, 5vw, 80px);
  background: var(--hf-cyan);
  opacity: .065;
  transform: rotate(-18.435deg);
}
.vision::after {
  height: 1px;
  background: var(--h-green);
  opacity: .35;
}
header {
  display: grid;
  grid-template-columns: 1fr 2fr;
}
.h-kicker {
  align-self: start;
  color: inherit;
  margin: 8px 0 0;
  border: 0;
  padding: 0;
}
p {
  margin: 0;
  font-size: clamp(30px, 3.75vw, 58px);
  font-weight: 650;
  line-height: 1.06;
  letter-spacing: -.045em;
  max-width: 25ch;
  text-wrap: balance;
}
ol {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  list-style: none;
  margin: clamp(32px, 4vw, 62px) 0 34px;
  padding: 0;
  row-gap: 30px;
}
li {
  position: relative;
  padding: 16px 12px 0 0;
  border-top: 1px solid color-mix(in srgb, currentColor 24%, transparent);
}
li::before {
  content: '';
  position: absolute;
  top: -4px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--h-green);
}
b {
  display: block;
  font-size: clamp(52px, 7.8vw, 110px);
  line-height: 1;
  font-weight: 750;
  letter-spacing: -.065em;
}
li:first-child b, a span {
  color: var(--h-green);
}
li span {
  display: block;
  margin-top: 6px;
  font: 500 clamp(14px, 1.25vw, 19px)/1.3 var(--vp-font-family-mono);
  color: var(--hf-paper-2);
}
a {
  font-size: 15px;
  font-weight: 600;
  color: inherit;
}
a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
@media (max-width: 720px) {
  header {
    display: block;
  }
  .h-kicker {
    margin: 0 0 18px;
  }
  ol {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 20px;
  }
  li span {
    font-size: 13px;
    overflow-wrap: anywhere;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .active::after {
    animation: draw 1.3s var(--h-ease);
  }
  .active li::before {
    animation: beat .65s ease-out calc(var(--i) * .11s);
  }
}
@keyframes draw {
  from { transform: rotate(-18.435deg) scaleX(0); }
}
@keyframes beat {
  40% { transform: scale(2); }
}
</style>
