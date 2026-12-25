// node_modules/preact/dist/preact.mjs
var l;
l = { __e: function(n2, l2, u3, t2) {
  for (var i2, r2, o2; l2 = l2.__; ) if ((i2 = l2.__c) && !i2.__) try {
    if ((r2 = i2.constructor) && null != r2.getDerivedStateFromError && (i2.setState(r2.getDerivedStateFromError(n2)), o2 = i2.__d), null != i2.componentDidCatch && (i2.componentDidCatch(n2, t2 || {}), o2 = i2.__d), o2) return i2.__E = i2;
  } catch (l3) {
    n2 = l3;
  }
  throw n2;
} }, "function" == typeof Promise ? Promise.prototype.then.bind(Promise.resolve()) : setTimeout, Math.random().toString(8);

// node_modules/preact/jsx-runtime/dist/jsxRuntime.mjs
var f2 = 0;
function u2(e2, t2, n2, o2, i2, u3) {
  t2 || (t2 = {});
  var a2, c2, p2 = t2;
  if ("ref" in p2) for (c2 in p2 = {}, t2) "ref" == c2 ? a2 = t2[c2] : p2[c2] = t2[c2];
  var l2 = { type: e2, props: p2, key: n2, ref: a2, __k: null, __: null, __b: 0, __e: null, __c: null, constructor: void 0, __v: --f2, __i: -1, __u: 0, __source: i2, __self: u3 };
  if ("function" == typeof e2 && (a2 = e2.defaultProps)) for (c2 in a2) void 0 === p2[c2] && (p2[c2] = a2[c2]);
  return l.vnode && l.vnode(l2), l2;
}

// src/components/OverflowList.tsx
var OverflowList = ({
  children,
  ...props
}) => {
  return /* @__PURE__ */ u2("ul", { ...props, class: [props.class, "overflow"].filter(Boolean).join(" "), id: props.id, children: [
    children,
    /* @__PURE__ */ u2("li", { class: "overflow-end" })
  ] });
};
var numLists = 0;
var OverflowList_default = () => {
  const id = `list-${numLists++}`;
  return {
    OverflowList: (props) => /* @__PURE__ */ u2(OverflowList, { ...props, id }),
    overflowListAfterDOMLoaded: `
document.addEventListener("nav", (e) => {
  const ul = document.getElementById("${id}")
  if (!ul) return

  const end = ul.querySelector(".overflow-end")
  if (!end) return

  const scrollContainer = ul.parentElement
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const parentUl = entry.target.parentElement
      if (!parentUl) return
      if (entry.isIntersecting) {
        parentUl.classList.remove("gradient-active")
      } else {
        parentUl.classList.add("gradient-active")
      }
    }
  }, scrollContainer ? { root: scrollContainer } : undefined)

  observer.observe(end)
  window.addCleanup(() => observer.disconnect())
})
`
  };
};

// node_modules/@quartz-community/utils/dist/lang.js
function classNames(...classes) {
  return classes.filter(Boolean).join(" ");
}

// src/i18n/locales/en-US.ts
var en_US_default = {
  components: {
    explorer: {
      title: "Explorer"
    }
  }
};

// src/i18n/locales/en-GB.ts
var en_GB_default = {
  components: {
    explorer: {
      title: "Explorer"
    }
  }
};

// src/i18n/locales/ar-SA.ts
var ar_SA_default = {
  components: {
    explorer: {
      title: "\u0627\u0644\u0645\u0633\u062A\u0639\u0631\u0636"
    }
  }
};

// src/i18n/locales/ca-ES.ts
var ca_ES_default = {
  components: {
    explorer: {
      title: "Explorador"
    }
  }
};

// src/i18n/locales/cs-CZ.ts
var cs_CZ_default = {
  components: {
    explorer: {
      title: "Proch\xE1zet"
    }
  }
};

// src/i18n/locales/de-DE.ts
var de_DE_default = {
  components: {
    explorer: {
      title: "Explorer"
    }
  }
};

// src/i18n/locales/es-ES.ts
var es_ES_default = {
  components: {
    explorer: {
      title: "Explorador"
    }
  }
};

// src/i18n/locales/fa-IR.ts
var fa_IR_default = {
  components: {
    explorer: {
      title: "\u0645\u0637\u0627\u0644\u0628"
    }
  }
};

// src/i18n/locales/fi-FI.ts
var fi_FI_default = {
  components: {
    explorer: {
      title: "Selain"
    }
  }
};

// src/i18n/locales/fr-FR.ts
var fr_FR_default = {
  components: {
    explorer: {
      title: "Explorateur"
    }
  }
};

// src/i18n/locales/he-IL.ts
var he_IL_default = {
  components: {
    explorer: {
      title: "\u05E1\u05D9\u05D9\u05E8"
    }
  }
};

// src/i18n/locales/hu-HU.ts
var hu_HU_default = {
  components: {
    explorer: {
      title: "F\xE1jlb\xF6ng\xE9sz\u0151"
    }
  }
};

// src/i18n/locales/id-ID.ts
var id_ID_default = {
  components: {
    explorer: {
      title: "Penjelajah"
    }
  }
};

// src/i18n/locales/it-IT.ts
var it_IT_default = {
  components: {
    explorer: {
      title: "Esplora"
    }
  }
};

// src/i18n/locales/ja-JP.ts
var ja_JP_default = {
  components: {
    explorer: {
      title: "\u30A8\u30AF\u30B9\u30D7\u30ED\u30FC\u30E9\u30FC"
    }
  }
};

// src/i18n/locales/kk-KZ.ts
var kk_KZ_default = {
  components: {
    explorer: {
      title: "\u0417\u0435\u0440\u0442\u0442\u0435\u0443\u0448\u0456"
    }
  }
};

// src/i18n/locales/ko-KR.ts
var ko_KR_default = {
  components: {
    explorer: {
      title: "\uD0D0\uC0C9\uAE30"
    }
  }
};

// src/i18n/locales/lt-LT.ts
var lt_LT_default = {
  components: {
    explorer: {
      title: "Nar\u0161ykl\u0117"
    }
  }
};

// src/i18n/locales/nb-NO.ts
var nb_NO_default = {
  components: {
    explorer: {
      title: "Utforsker"
    }
  }
};

// src/i18n/locales/nl-NL.ts
var nl_NL_default = {
  components: {
    explorer: {
      title: "Verkenner"
    }
  }
};

// src/i18n/locales/pl-PL.ts
var pl_PL_default = {
  components: {
    explorer: {
      title: "Przegl\u0105daj"
    }
  }
};

// src/i18n/locales/pt-BR.ts
var pt_BR_default = {
  components: {
    explorer: {
      title: "Explorador"
    }
  }
};

// src/i18n/locales/ro-RO.ts
var ro_RO_default = {
  components: {
    explorer: {
      title: "Explorator"
    }
  }
};

// src/i18n/locales/ru-RU.ts
var ru_RU_default = {
  components: {
    explorer: {
      title: "\u041F\u0440\u043E\u0432\u043E\u0434\u043D\u0438\u043A"
    }
  }
};

// src/i18n/locales/th-TH.ts
var th_TH_default = {
  components: {
    explorer: {
      title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2B\u0E19\u0E49\u0E32"
    }
  }
};

// src/i18n/locales/tr-TR.ts
var tr_TR_default = {
  components: {
    explorer: {
      title: "Gezgin"
    }
  }
};

// src/i18n/locales/uk-UA.ts
var uk_UA_default = {
  components: {
    explorer: {
      title: "\u041F\u0440\u043E\u0432\u0456\u0434\u043D\u0438\u043A"
    }
  }
};

// src/i18n/locales/vi-VN.ts
var vi_VN_default = {
  components: {
    explorer: {
      title: "N\u1ED9i dung"
    }
  }
};

// src/i18n/locales/zh-CN.ts
var zh_CN_default = {
  components: {
    explorer: {
      title: "\u63A2\u7D22"
    }
  }
};

// src/i18n/locales/zh-TW.ts
var zh_TW_default = {
  components: {
    explorer: {
      title: "\u63A2\u7D22"
    }
  }
};

// src/i18n/index.ts
var locales = {
  "en-US": en_US_default,
  "en-GB": en_GB_default,
  "ar-SA": ar_SA_default,
  "ca-ES": ca_ES_default,
  "cs-CZ": cs_CZ_default,
  "de-DE": de_DE_default,
  "es-ES": es_ES_default,
  "fa-IR": fa_IR_default,
  "fi-FI": fi_FI_default,
  "fr-FR": fr_FR_default,
  "he-IL": he_IL_default,
  "hu-HU": hu_HU_default,
  "id-ID": id_ID_default,
  "it-IT": it_IT_default,
  "ja-JP": ja_JP_default,
  "kk-KZ": kk_KZ_default,
  "ko-KR": ko_KR_default,
  "lt-LT": lt_LT_default,
  "nb-NO": nb_NO_default,
  "nl-NL": nl_NL_default,
  "pl-PL": pl_PL_default,
  "pt-BR": pt_BR_default,
  "ro-RO": ro_RO_default,
  "ru-RU": ru_RU_default,
  "th-TH": th_TH_default,
  "tr-TR": tr_TR_default,
  "uk-UA": uk_UA_default,
  "vi-VN": vi_VN_default,
  "zh-CN": zh_CN_default,
  "zh-TW": zh_TW_default
};
function i18n(locale) {
  return locales[locale] || en_US_default;
}

// src/components/styles/explorer.scss
var explorer_default = `@charset "UTF-8";
@media all and (max-width: 800px) {
  .page > #quartz-body > :not(.sidebar.left:has(.explorer)) {
    transition: transform 300ms ease-in-out;
  }
  .page > #quartz-body.lock-scroll > :not(.sidebar.left:has(.explorer)) {
    transform: translateX(100dvw);
    transition: transform 300ms ease-in-out;
  }
  .page > #quartz-body .sidebar.left:has(.explorer) {
    box-sizing: border-box;
    position: sticky;
    background-color: var(--light);
    padding: 1rem 0 1rem 0;
    margin: 0;
  }
  .page > #quartz-body .hide-until-loaded ~ .explorer-content {
    display: none;
  }
}
.explorer {
  display: flex;
  flex-direction: column;
  overflow-y: hidden;
  min-height: 1.2rem;
  flex: 0 1 auto;
}

.explorer.collapsed {
  flex: 0 1 1.2rem;
}

.explorer.collapsed .fold {
  transform: rotateZ(-90deg);
}

.explorer .fold {
  margin-left: 0.5rem;
  transition: transform 0.3s ease;
  opacity: 0.8;
}

@media all and (max-width: 800px) {
  .explorer {
    order: -1;
    height: initial;
    overflow: hidden;
    flex-shrink: 0;
    align-self: flex-start;
    margin-top: auto;
    margin-bottom: auto;
  }
}
.explorer button.mobile-explorer {
  display: none;
}

.explorer button.desktop-explorer {
  display: flex;
}

@media all and (max-width: 800px) {
  .explorer button.mobile-explorer {
    display: flex;
  }
  .explorer button.desktop-explorer {
    display: none;
  }
}
.explorer svg {
  pointer-events: all;
  transition: transform 0.35s ease;
}

.explorer svg > polyline {
  pointer-events: none;
}

button.mobile-explorer,
button.desktop-explorer {
  background-color: transparent;
  border: none;
  text-align: left;
  cursor: pointer;
  padding: 0;
  color: var(--dark);
  display: flex;
  align-items: center;
}

button.mobile-explorer h2,
button.desktop-explorer h2 {
  font-size: 1rem;
  display: inline-block;
  margin: 0;
}

.explorer-content {
  list-style: none;
  overflow: hidden;
  overflow-y: auto;
  margin-top: 0.5rem;
}

.explorer-content ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

.explorer-content ul.explorer-ul {
  overscroll-behavior: contain;
}

.explorer-content ul li > a {
  color: var(--dark);
  opacity: 0.75;
  pointer-events: all;
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* folder identity: --fc set inline by explorer.inline.ts (same palette as the
   graph). Light mode mixes toward darkgray for contrast on paper; dark mode
   keeps the palette near-raw \u2014 it was picked for dark backgrounds. */
.explorer-content li {
  --folder-fg: color-mix(in srgb, var(--fc, var(--secondary)) 55%, var(--darkgray));
  --folder-border: color-mix(in srgb, var(--fc, var(--secondary)) 30%, var(--lightgray));
}

[saved-theme=dark] .explorer-content li {
  --folder-fg: color-mix(in srgb, var(--fc, var(--secondary)) 85%, white);
  --folder-border: color-mix(in srgb, var(--fc, var(--secondary)) 40%, var(--lightgray));
}

.explorer-content ul li > a.active {
  opacity: 1;
  color: var(--tertiary);
}

.explorer-content .folder-outer {
  visibility: collapse;
  display: grid;
  grid-template-rows: 0fr;
  transition-property: grid-template-rows, visibility;
  transition-duration: 0.3s;
  transition-timing-function: ease-in-out;
}

.explorer-content .folder-outer.open {
  visibility: visible;
  grid-template-rows: 1fr;
}

.explorer-content .folder-outer > ul {
  overflow: hidden;
  margin-left: 6px;
  padding-left: 0.8rem;
  border-left: 1px solid var(--folder-border, var(--lightgray));
}

.folder-container {
  flex-direction: row;
  display: flex;
  align-items: center;
  user-select: none;
}

.folder-container > div {
  flex: 1;
  min-width: 0;
}

.folder-container div > a {
  color: var(--folder-fg, var(--secondary));
  font-family: var(--headerFont);
  /* LOCI PATCH: Cormorant's x-height is ~0.40em to Source Sans' 0.49em, so a
     folder needs ~1.2x the notes' size to stop reading smaller than them */
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.5rem;
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.folder-container div > a:hover {
  color: var(--tertiary);
}

.folder-container div > button {
  color: var(--dark);
  background-color: transparent;
  border: none;
  text-align: left;
  cursor: pointer;
  padding-left: 0;
  padding-right: 0;
  display: flex;
  align-items: center;
  font-family: var(--headerFont);
}

.folder-container div > button {
  width: 100%;
  min-width: 0;
}

.folder-container div > button span {
  font-size: 1.2rem; /* LOCI PATCH: see .folder-container div > a */
  display: block;
  color: var(--folder-fg, var(--secondary));
  font-weight: 600;
  margin: 0;
  line-height: 1.5rem;
  pointer-events: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.folder-icon {
  margin-right: 5px;
  color: var(--folder-fg, var(--secondary));
  cursor: pointer;
  transition: transform 0.3s ease;
  backface-visibility: visible;
  flex-shrink: 0;
}

li:has(> .folder-outer:not(.open)) > .folder-container > svg {
  transform: rotate(-90deg);
}

.folder-icon:hover {
  color: var(--tertiary);
}

@media all and (max-width: 800px) {
  .explorer.collapsed {
    flex: 0 0 34px;
  }
  .explorer.collapsed > .explorer-content {
    transform: translateX(-100vw);
    visibility: hidden;
  }
  .explorer:not(.collapsed) {
    flex: 0 0 34px;
  }
  .explorer:not(.collapsed) > .explorer-content {
    transform: translateX(0);
    visibility: visible;
  }
  .explorer .explorer-content {
    box-sizing: border-box;
    z-index: 100;
    position: absolute;
    top: 0;
    left: 0;
    margin-top: 0;
    background-color: var(--light);
    max-width: 100vw;
    width: 100vw;
    transform: translateX(-100vw);
    transition: transform 200ms ease, visibility 200ms ease;
    overflow: hidden;
    padding: 4rem 0 2rem 0;
    height: 100dvh;
    max-height: 100dvh;
    visibility: hidden;
  }
  .explorer .mobile-explorer {
    margin: 0;
    padding: 5px;
    z-index: 101;
  }
  .explorer .mobile-explorer.hide-until-loaded {
    display: none;
  }
  .explorer .mobile-explorer .lucide-menu {
    stroke: var(--darkgray);
  }
}
@media all and (max-width: 800px) {
  .mobile-no-scroll .explorer-content > .explorer-ul {
    overscroll-behavior: contain;
  }
}`;

// src/components/scripts/explorer.inline.ts
var explorer_inline_default = `var M=Object.hasOwnProperty;function y(u){let e=P(W(u,"index"),!0);return e.length===0?"/":e}function I(){return typeof document>"u"?"":document.body?.dataset?.basepath??""}function x(u,e){let t=e??I(),D=u.startsWith("/")?u:"/"+u;return t+D}function O(u,e){return u===e||u.endsWith("/"+e)}function W(u,e){return O(u,e)&&(u=u.slice(0,-e.length)),u}function P(u,e){return u.startsWith("/")&&(u=u.substring(1)),!e&&u.endsWith("/")&&(u=u.slice(0,-1)),u}var v=class u{constructor(e,t){this.children=[],this.slugSegments=e,this.data=t||null,this.isFolder=!1,this.fileSegmentHint=null,this.displayNameOverride=void 0}get displayName(){return this.displayNameOverride!==void 0?this.displayNameOverride:(this.data?.title==="index"?void 0:this.data?.title)||this.fileSegmentHint||this.slugSegment||""}set displayName(e){this.displayNameOverride=e}get slug(){let e=this.slugSegments.join("/");return this.isFolder?e+"/index":e}get slugSegment(){return this.slugSegments[this.slugSegments.length-1]||""}makeChild(e,t){let D=[...this.slugSegments,e[0]],o=new u(D,t);return this.children.push(o),o}insert(e,t){if(e.length===0)return;this.isFolder=!0;let D=e[0];if(e.length===1)D==="index"?this.data||(this.data=t):this.makeChild(e,t);else{let o=this.children.find(F=>F.slugSegment===D);o||(o=this.makeChild(e,void 0));let n=(t.filePath||t.slug||"").split("/");o.fileSegmentHint=n[n.length-e.length],o.insert(e.slice(1),t)}}add(e){this.insert(e.slug.split("/"),e)}sort(e){this.children.sort(e),this.children.forEach(t=>t.sort(e))}filter(e){this.children=this.children.filter(e),this.children.forEach(t=>t.filter(e))}map(e){e(this),this.children.forEach(t=>t.map(e))}static fromEntries(e){let t=new u([],null);return e.forEach(([,D])=>t.add(D)),t}},b=["#9b7ede","#d4a94e","#6ab7e0","#ef7b6d","#7fb069","#4ecdc4","#e0a1c9","#8fa6d4"],w={alignment:"#b8513f",travel:"#c47a3c",work:"#c9a24a",friends:"#6e9468",shared:"#4f7aa6",library:"#53579a",meaning:"#86679f"};function j(u){let e=u.toLowerCase();if(w[e])return w[e];let t=0;for(let D=0;D<u.length;D++)t=t*31+u.charCodeAt(D)>>>0;return b[t%b.length]}var R=(u,e)=>!u.isFolder&&!e.isFolder||u.isFolder&&e.isFolder?u.displayName.localeCompare(e.displayName,void 0,{numeric:!0,sensitivity:"base"}):!u.isFolder&&e.isFolder?1:-1,q=u=>u.slugSegment!=="tags";function H(u,e,t,D){return t&&u.filter(t),D&&u.map(D),e&&u.sort(e),u}async function _(u){try{console.log("[Explorer] Fetching content index...");let e=await fetchData;if(console.log("[Explorer] Fetched data keys:",Object.keys(e).slice(0,5)),!e)return console.error("[Explorer] No data received"),null;let t=e.content||e,D=Object.entries(t);if(console.log("[Explorer] Entry count:",D.length),D.length===0)return console.warn("[Explorer] No content entries found"),null;let o=v.fromEntries(D);console.log("[Explorer] Trie root children:",o.children.length);try{let r=await fetch(x("static/assetIndex.json"));if(r.ok)for(let C of await r.json())o.add({...C,asset:!0})}catch(r){console.warn("[Explorer] No asset index:",r)}try{let r=await fetch(x("static/categoryIndex.json"));if(r.ok)for(let[C,i]of Object.entries(await r.json()))for(let s of i){let d=s.slug.split("/").pop();o.add({...s,slug:C+"/"+d,href:s.slug})}}catch(r){console.warn("[Explorer] No category index:",r)}let n=R,F=q,f=null;if(u)try{let r=JSON.parse(u);r.sortFn&&(n=new Function("a","b","return ("+r.sortFn+")(a, b)")),r.filterFn&&(F=new Function("node","return ("+r.filterFn+")(node)")),r.mapFn&&(f=new Function("node","("+r.mapFn+")(node)"))}catch(r){console.error("Error parsing data functions:",r)}return H(o,n,F,f)}catch(e){return console.error("Error building file trie:",e),null}}var L=0;function N(u,e,t,D,o,n=""){let F=document.getElementById("template-folder"),f=document.getElementById("template-file");if(!F||!f)return;let r=n?n+"/"+u.slugSegment:u.slugSegment,C=y(t);if(u.isFolder){let i=F.content.cloneNode(!0),s=i.querySelector(".folder-container"),d=i.querySelector(".folder-button"),m=i.querySelector(".folder-title"),c=i.querySelector(".folder-outer"),a=i.querySelector(".content");if(m&&(m.textContent=u.displayName||u.slugSegment),s&&(s.dataset.folderpath=u.slug),n===""){let l=i.querySelector("li");l&&l.style.setProperty("--fc",j(u.slugSegment))}if(D==="link"&&d){let l=document.createElement("a");l.className=d.className;let h=y(u.slug);l.href=x(h||""),m?l.appendChild(m):l.textContent=u.displayName||u.slugSegment,d.replaceWith(l),d=l}let A=o[u.slug]!==void 0?o[u.slug]:!0,E=y(u.slug),B=E&&E===C.slice(0,E.length);if((!A||B)&&c&&c.classList.add("open"),u.children&&u.children.length>0&&a)for(let l of u.children)N(l,a,t,D,o,r);e.appendChild(i)}else if(u.data){let i=f.content.cloneNode(!0),s=i.querySelector("a");if(s){let d=u.data.href??u.data.slug;s.href=x(d),s.textContent=u.displayName||u.slugSegment,u.data.origin&&(s.classList.add("category-guest"),s.title="in "+u.data.origin),u.data.asset&&(s.dataset.routerIgnore=""),d===t&&s.classList.add("active","is-active")}e.appendChild(i)}}async function T(u){let e=++L;try{console.log("[Explorer] Nav event received, generation:",e);let t=(u.detail?.url||"").replace(/^\\/+/,""),D=document.querySelectorAll("div.explorer");console.log("[Explorer] Found",D.length,"explorers");let o={};try{JSON.parse(localStorage.getItem("fileTree")||"[]").forEach(F=>{o[F.path]=F.collapsed})}catch(n){console.error("[Explorer] Error loading saved state:",n)}for(let n of D){let F=n.querySelector(".explorer-ul");if(!F){console.warn("[Explorer] No explorer-ul found");continue}F.innerHTML='<li class="overflow-end"></li>';let f=n.dataset.dataFns,r=n.dataset.behavior||"collapse";console.log("[Explorer] Starting tree build...");let C=await _(f);if(e===L){if(console.log("[Explorer] Render generation is current, rendering tree"),console.log("[Explorer] Trie result:",C?"success":"null"),C&&C.children&&C.children.length>0){F.innerHTML='<li class="overflow-end"></li>',console.log("[Explorer] Rendering",C.children.length,"children");for(let a of C.children)N(a,F,t,r,o,"");console.log("[Explorer] Render complete, final list length:",F.children.length)}else console.warn("[Explorer] No trie or empty children");let c=sessionStorage.getItem("explorerScrollTop");if(c)F.scrollTop=parseInt(c,10);else{let a=F.querySelector(".active");a&&a.scrollIntoView({behavior:"smooth"})}}else console.log("[Explorer] Stale render generation, skipping tree render");let i=[],s=n.getElementsByClassName("explorer-toggle");for(let c of s){let a=function(){let A=this.closest(".explorer");if(!A)return;let E=A.classList.toggle("collapsed");this.setAttribute("aria-expanded",E?"false":"true"),E?document.documentElement.classList.remove("mobile-no-scroll"):document.documentElement.classList.add("mobile-no-scroll")};c.addEventListener("click",a),i.push(()=>c.removeEventListener("click",a))}let d=n.getElementsByClassName("folder-icon");for(let c of d){let a=function(A){A.stopPropagation();let E=this.parentElement;if(!E)return;let B=E.nextElementSibling;if(!B)return;B.classList.toggle("open");let l=!B.classList.contains("open"),h=E.dataset.folderpath,g=JSON.parse(localStorage.getItem("fileTree")||"[]"),p=g.findIndex(S=>S.path===h);p>=0?g[p].collapsed=l:g.push({path:h,collapsed:l}),localStorage.setItem("fileTree",JSON.stringify(g))};c.addEventListener("click",a),i.push(()=>c.removeEventListener("click",a))}let m=n.getElementsByClassName("folder-button");for(let c of m){let a=function(A){let E=this.closest(".folder-container");if(!E)return;let B=n.dataset.behavior||"collapse",l=E.nextElementSibling,h=E.dataset.folderpath;if(B!=="link"){if(A.stopPropagation(),!l)return;l.classList.toggle("open");let g=!l.classList.contains("open"),p=JSON.parse(localStorage.getItem("fileTree")||"[]"),S=p.findIndex(k=>k.path===h);S>=0?p[S].collapsed=g:p.push({path:h,collapsed:g}),localStorage.setItem("fileTree",JSON.stringify(p))}};c.addEventListener("click",a),i.push(()=>c.removeEventListener("click",a))}typeof window<"u"&&window.addCleanup&&window.addCleanup(()=>i.forEach(c=>c()))}for(let n of document.getElementsByClassName("explorer")){let F=n.querySelector(".mobile-explorer");F&&(window.matchMedia("(max-width: 800px)").matches&&n.classList.add("collapsed"),F.classList.remove("hide-until-loaded"),F.checkVisibility&&F.checkVisibility()&&(n.classList.add("collapsed"),F.setAttribute("aria-expanded","false"),document.documentElement.classList.remove("mobile-no-scroll")))}}catch(t){console.error("[Explorer] Fatal error in nav handler:",t)}}document.addEventListener("nav",T);document.addEventListener("render",T);document.addEventListener("prenav",()=>{let u=document.querySelector(".explorer-ul");u&&sessionStorage.setItem("explorerScrollTop",u.scrollTop.toString())});
`;

// src/components/Explorer.tsx
var defaultOptions = {
  folderDefaultState: "collapsed",
  folderClickBehavior: "link",
  useSavedState: true,
  mapFn: (node) => {
    return node;
  },
  sortFn: (a2, b2) => {
    if (a2.isFolder && b2.isFolder && a2.slugSegments?.length === 1 && b2.slugSegments?.length === 1) {
      const chakra = ["alignment", "travel", "work", "friends", "shared", "library", "meaning"];
      const ai = chakra.indexOf((a2.slugSegment || "").toLowerCase());
      const bi = chakra.indexOf((b2.slugSegment || "").toLowerCase());
      if (ai !== bi) {
        return (ai < 0 ? chakra.length : ai) - (bi < 0 ? chakra.length : bi);
      }
    }
    if (!a2.isFolder && !b2.isFolder || a2.isFolder && b2.isFolder) {
      return (a2.displayName || "").localeCompare(b2.displayName || "", void 0, {
        numeric: true,
        sensitivity: "base"
      });
    }
    if (!a2.isFolder && b2.isFolder) {
      return 1;
    }
    return -1;
  },
  filterFn: (node) => node.slugSegment !== "tags",
  order: ["filter", "map", "sort"]
};
var numExplorers = 0;
function concatenateResources(...resources) {
  return resources.filter((r2) => !!r2).join("\n");
}
var Explorer_default = ((userOpts) => {
  const opts = { ...defaultOptions, ...userOpts };
  const { OverflowList: OverflowList2, overflowListAfterDOMLoaded } = OverflowList_default();
  const ExplorerComponent = (props) => {
    const { cfg } = props;
    const displayClass = props.displayClass;
    const id = `explorer-${numExplorers++}`;
    const locale = cfg?.locale ?? "en-US";
    const title = opts.title ?? i18n(locale).components.explorer.title;
    return /* @__PURE__ */ u2(
      "div",
      {
        class: classNames(displayClass, "explorer", "nav-files-container"),
        "data-behavior": opts.folderClickBehavior,
        "data-collapsed": opts.folderDefaultState,
        "data-savestate": opts.useSavedState,
        "data-data-fns": JSON.stringify({
          order: opts.order,
          sortFn: opts.sortFn?.toString(),
          filterFn: opts.filterFn?.toString(),
          mapFn: opts.mapFn?.toString()
        }),
        children: [
          /* @__PURE__ */ u2(
            "button",
            {
              type: "button",
              class: "explorer-toggle mobile-explorer hide-until-loaded",
              "data-mobile": true,
              "aria-controls": id,
              "aria-label": i18n(cfg?.locale ?? "en-US").components.explorer.title,
              children: /* @__PURE__ */ u2(
                "svg",
                {
                  xmlns: "http://www.w3.org/2000/svg",
                  width: "24",
                  height: "24",
                  viewBox: "0 0 24 24",
                  "stroke-width": "2",
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  class: "lucide-menu",
                  children: [
                    /* @__PURE__ */ u2("line", { x1: "4", x2: "20", y1: "12", y2: "12" }),
                    /* @__PURE__ */ u2("line", { x1: "4", x2: "20", y1: "6", y2: "6" }),
                    /* @__PURE__ */ u2("line", { x1: "4", x2: "20", y1: "18", y2: "18" })
                  ]
                }
              )
            }
          ),
          /* @__PURE__ */ u2(
            "button",
            {
              type: "button",
              class: "title-button explorer-toggle desktop-explorer",
              "data-mobile": false,
              "aria-expanded": true,
              children: [
                /* @__PURE__ */ u2("h2", { children: title }),
                /* @__PURE__ */ u2(
                  "svg",
                  {
                    xmlns: "http://www.w3.org/2000/svg",
                    width: "14",
                    height: "14",
                    viewBox: "5 8 14 8",
                    fill: "none",
                    stroke: "currentColor",
                    "stroke-width": "2",
                    "stroke-linecap": "round",
                    "stroke-linejoin": "round",
                    class: "fold",
                    children: /* @__PURE__ */ u2("polyline", { points: "6 9 12 15 18 9" })
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ u2("div", { id, class: "explorer-content", "aria-expanded": false, role: "group", children: /* @__PURE__ */ u2(OverflowList2, { class: "explorer-ul" }) }),
          /* @__PURE__ */ u2("template", { id: "template-file", children: /* @__PURE__ */ u2("li", { children: /* @__PURE__ */ u2("a", { href: "#", class: "nav-file-title tree-item-self" }) }) }),
          /* @__PURE__ */ u2("template", { id: "template-folder", children: /* @__PURE__ */ u2("li", { children: [
            /* @__PURE__ */ u2("div", { class: "folder-container nav-folder-title tree-item-self", children: [
              /* @__PURE__ */ u2(
                "svg",
                {
                  xmlns: "http://www.w3.org/2000/svg",
                  width: "12",
                  height: "12",
                  viewBox: "5 8 14 8",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "2",
                  "stroke-linecap": "round",
                  "stroke-linejoin": "round",
                  class: "folder-icon nav-folder-collapse-indicator collapse-icon",
                  children: /* @__PURE__ */ u2("polyline", { points: "6 9 12 15 18 9" })
                }
              ),
              /* @__PURE__ */ u2("div", { children: /* @__PURE__ */ u2("button", { class: "folder-button", children: /* @__PURE__ */ u2("span", { class: "folder-title" }) }) })
            ] }),
            /* @__PURE__ */ u2("div", { class: "folder-outer", children: /* @__PURE__ */ u2("ul", { class: "content tree-item-children" }) })
          ] }) })
        ]
      }
    );
  };
  ExplorerComponent.css = explorer_default;
  ExplorerComponent.afterDOMLoaded = concatenateResources(explorer_inline_default, overflowListAfterDOMLoaded);
  return ExplorerComponent;
});

export { Explorer_default as Explorer };
//# sourceMappingURL=index.js.map
//# sourceMappingURL=index.js.map