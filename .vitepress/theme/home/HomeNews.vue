<script setup lang="ts">
import { data as posts } from '../posts.data.mts'

const latest = posts.filter(post => post.kind === 'news').slice(0, 5)
</script>

<template>
  <section id="news" class="h-section h-alt" aria-labelledby="news-title">
    <div class="h-wrap">
      <header>
        <h2 id="news-title" class="h-h2">News</h2>
        <a class="h-link" href="/news/">All news <span aria-hidden="true">→</span></a>
        <a class="h-link" href="/news/feed.rss" target="_blank" rel="noopener noreferrer"
          aria-label="RSS feed for news (opens in a new tab)">RSS</a>
      </header>
      <div class="stories">
        <a v-for="(post, i) in latest" :key="post.url" :href="post.url" class="story">
          <div class="byline">
            <strong>{{ post.tag }}</strong>
            <time :datetime="post.iso">{{ post.date }}</time>
            <span class="h-external" aria-hidden="true" />
          </div>
          <h3>{{ post.title }}</h3>
          <p v-if="!i">{{ post.description }}</p>
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
header, .byline {
  display: flex;
  align-items: center;
  gap: 20px;
}
header {
  margin-bottom: 36px;
}
h2, time {
  margin-right: auto;
}
.stories {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 clamp(32px, 6vw, 96px);
}
.story {
  display: block;
  border-top: 1px solid var(--h-line);
  padding: 20px 0;
  color: var(--h-ink);
}
.story:first-child {
  grid-row: span 4;
  border-top: 4px solid var(--h-green);
}
.byline {
  gap: 14px;
  font: 500 13px/1.4 var(--vp-font-family-mono);
  color: var(--h-ink-2);
}
strong {
  color: var(--h-accent);
  text-transform: uppercase;
}
.byline span {
  font-size: 21px;
  transition: transform .25s var(--h-ease);
}
h3 {
  font-size: clamp(18px, 1.6vw, 24px);
  line-height: 1.2;
  letter-spacing: -.025em;
  margin: 8px 0 0;
  font-weight: 650;
  text-wrap: pretty;
}
.story:first-child h3 {
  font-size: clamp(28px, 3.4vw, 52px);
  line-height: 1.08;
  letter-spacing: -.04em;
  margin-top: 22px;
}
p {
  font-size: clamp(16px, 1.4vw, 20px);
  line-height: 1.5;
  color: var(--h-ink-2);
  margin: 20px 0 0;
}
.story:is(:hover, :focus-visible) {
  color: var(--h-accent);
}
@media (prefers-reduced-motion: no-preference) {
  .story:is(:hover, :focus-visible) .byline span {
    transform: translate(3px, -3px);
  }
}
@media (max-width: 760px) {
  .stories {
    display: block;
  }
  header {
    margin-bottom: 22px;
  }
}
</style>
