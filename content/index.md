---
title: Loci
publish: true
---

<div class="rotunda-band">
  <div class="rotunda-stage">
  <nav class="frieze" id="vb-frieze" aria-label="Rooms of the vault"></nav>
  <div id="vault-brain" data-mini="1">
    <canvas id="vb-stars" aria-hidden="true"></canvas>
    <canvas id="vb-graph" role="img" aria-label="Live constellation of the vault — click to enter the observatory"></canvas>
    <div id="vb-tip"></div>
  </div>
  <button id="vb-expand" type="button" aria-label="Enter the mind: expand the constellation into the observatory" aria-expanded="false">
    <span class="vb-expand-ico" aria-hidden="true">⤢</span>
    <span class="vb-expand-txt">Enter the mind</span>
  </button>
  </div>
</div>

<section class="palace-hero">
  <p class="eyebrow">Nosce te ipsum</p>
  <h1>A palace<br>of the mind</h1>
  <p class="latin">Everything I have learned, kept in rooms — walk in, take what serves you.</p>
  <div class="vault-intro" id="vault-intro"></div>
  <section class="doors" hidden>
    <h2>The rooms</h2>
    <p class="sub">one door per wing of the vault — open one to see what it holds</p>
    <div class="door-row" data-vb-doors></div>
  </section>
  <div class="vault-intro" id="vault-outro"></div>
  <div class="colonnade-row">
    <aside class="pauseai">
      <a class="pauseai-badge" href="https://pauseai.be" target="_blank" rel="noopener" title="PauseAI Belgium" aria-label="PauseAI Belgium">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="currentColor" />
          <rect x="21" y="19" width="8" height="26" rx="2" fill="#fff" />
          <rect x="35" y="19" width="8" height="26" rx="2" fill="#fff" />
        </svg>
        <span class="mark-title">PauseAI</span>
        <span class="mark-sub">Belgium</span>
      </a>
      <a class="compendium-orb in-hall" href="/knowledge-compendium" data-router-ignore title="Human Knowledge Compendium">
        <img class="orb-day" src="/static/compendium-orb-day.webp" alt="" width="44" height="44" loading="lazy" />
        <img class="orb-night" src="/static/compendium-orb.webp" alt="" width="44" height="44" loading="lazy" />
        <span class="mark-title">Compendium</span>
        <span class="mark-sub">fifty plates of knowledge</span>
      </a>
    </aside>
    <div class="colonnade" aria-hidden="true">
      <span></span><span></span><span></span><span></span><span></span><span></span><span></span>
    </div>
    <aside class="compendium">
      <div class="world-mark">
        <a class="side-mark" href="/meaning/world-change/change-the-world" title="Pollinate Web: how to change the world">
          <img src="/static/bee-and-flower-logo.webp" alt="" width="242" height="144" loading="lazy" />
          <span class="mark-title">Pollinate Web</span>
        </a>
        <a class="mark-sub" href="https://dark-peace.nekoweb.org/" target="_blank" rel="noopener">drawn by DarkPeace</a>
      </div>
      <a class="side-mark virusion-mark in-hall" href="/static/virusion/" target="_blank" rel="noopener" title="Virusion, a browser game (in French)">
        <img src="/static/virusion/skin/soucoupe.png" alt="" width="100" height="88" loading="lazy" />
        <span class="mark-title">Virusion</span>
        <span class="mark-sub">an old game of mine</span>
      </a>
    </aside>
  </div>
  <div class="quote-slab">
    <blockquote id="rotating-quote">How others treat you is not a reflection of who you are. How you treat others is.</blockquote>
    <p class="attribution eyebrow" id="quote-source">from the hall of quotes</p>
  </div>
  <a class="clippy" href="https://youtu.be/2_Dtmpe9qaQ" target="_blank" rel="noopener" aria-label="It looks like you're building a memory palace. Need help?">
    <svg viewBox="0 0 64 104" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round">
        <path d="M18 44 V74 a13 13 0 0 0 26 0 V34 a8 8 0 0 0 -16 0 V68 a4.5 4.5 0 0 0 9 0 V48" />
        <path d="M15 12 a7 7 0 0 1 11 2" stroke-width="3" />
        <path d="M38 14 a7 7 0 0 1 11 -2" stroke-width="3" />
      </g>
      <g stroke="currentColor" stroke-width="3">
        <circle cx="22" cy="26" r="9" fill="#fff" />
        <circle cx="42" cy="26" r="9" fill="#fff" />
      </g>
      <circle cx="24" cy="28" r="3.5" fill="currentColor" />
      <circle cx="44" cy="28" r="3.5" fill="currentColor" />
    </svg>
  </a>
</section>

<section class="whoami-card" id="whoami-card">
  <div class="whoami-text">
    <div class="whoami-body" id="whoami-body"></div>
    <p class="whoami-random-row">
      <span class="whoami-random" id="whoami-random"></span>
      <button class="whoami-more" id="whoami-more" type="button" hidden>Read more</button>
    </p>
  </div>
  <img class="whoami-avatar" src="/static/bh-profile.webp" alt="Profile portrait" />
</section>
