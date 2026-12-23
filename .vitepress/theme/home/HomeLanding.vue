<script setup lang="ts">
import HomeNews from './HomeNews.vue'
import HeroFilm from './HeroFilm.vue'
import HomeVision from './HomeVision.vue'
import HumanizeFlow from './HumanizeFlow.vue'

const GITHUB = 'https://github.com/humanfia'
const REPO = 'https://github.com/humanfia/humanize'
const DOCS = 'https://humanfia.ai/humanize/'
</script>

<template>
  <div class="hf-home-root">
    <section class="h-hero h-wrap" aria-labelledby="hero-title">
      <div class="h-hero-copy">
        <p class="h-kicker">Open-source agent flows</p>
        <h1 id="hero-title" class="h-display">We build the<br />flow around<br />the agents<span>.</span></h1>
        <p class="h-lead">Write a flow in Python. Let Humanize coordinate coding agents across sessions, workspaces and machines.</p>
        <div class="h-actions">
          <a class="h-btn h-btn-primary" :href="DOCS">Get started <span aria-hidden="true">→</span></a>
          <a class="h-btn h-btn-ghost" :href="GITHUB">GitHub <span class="h-external" aria-hidden="true" /></a>
        </div>
      </div>
      <HeroFilm />
    </section>

    <HomeVision />

    <HumanizeFlow />
    <HomeNews />

    <section class="h-section h-cta" aria-labelledby="cta-title">
      <div class="h-wrap h-center">
        <h2 id="cta-title" class="h-display">Run your first flow.</h2>
        <p class="h-lead">
          Explore the runtime on GitHub or start with a flow you can run and adapt.
        </p>
        <div class="h-actions h-center">
          <a class="h-btn h-btn-primary" :href="REPO" target="_blank" rel="noreferrer">Humanize on GitHub</a>
          <a class="h-btn h-btn-ghost" :href="DOCS" target="_blank" rel="noreferrer">Read the docs <span class="h-external" aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  </div>
</template>
