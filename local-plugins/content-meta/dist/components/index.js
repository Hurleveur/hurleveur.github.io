import { createRequire } from 'module';

const require$1 = createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x2) => typeof require$1 !== "undefined" ? require$1 : typeof Proxy !== "undefined" ? new Proxy(x2, {
  get: (a2, b2) => (typeof require$1 !== "undefined" ? require$1 : a2)[b2]
}) : x2)(function(x2) {
  if (typeof require$1 !== "undefined") return require$1.apply(this, arguments);
  throw Error('Dynamic require of "' + x2 + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  __defProp(target, "default", { value: mod, enumerable: true }) ,
  mod
));

// node_modules/reading-time/lib/reading-time.js
var require_reading_time = __commonJS({
  "node_modules/reading-time/lib/reading-time.js"(exports$1, module) {
    function codeIsInRanges(number, arrayOfRanges) {
      return arrayOfRanges.some(
        ([lowerBound, upperBound]) => lowerBound <= number && number <= upperBound
      );
    }
    function isCJK(c2) {
      if ("string" !== typeof c2) {
        return false;
      }
      const charCode = c2.charCodeAt(0);
      return codeIsInRanges(
        charCode,
        [
          // Hiragana (Katakana not included on purpose,
          // context: https://github.com/ngryman/reading-time/pull/35#issuecomment-853364526)
          // If you think Katakana should be included and have solid reasons, improvement is welcomed
          [12352, 12447],
          // CJK Unified ideographs
          [19968, 40959],
          // Hangul
          [44032, 55203],
          // CJK extensions
          [131072, 191456]
        ]
      );
    }
    function isAnsiWordBound(c2) {
      return " \n\r	".includes(c2);
    }
    function isPunctuation(c2) {
      if ("string" !== typeof c2) {
        return false;
      }
      const charCode = c2.charCodeAt(0);
      return codeIsInRanges(
        charCode,
        [
          [33, 47],
          [58, 64],
          [91, 96],
          [123, 126],
          // CJK Symbols and Punctuation
          [12288, 12351],
          // Full-width ASCII punctuation variants
          [65280, 65519]
        ]
      );
    }
    function readingTime2(text, options = {}) {
      let words = 0, start = 0, end = text.length - 1;
      const wordsPerMinute = options.wordsPerMinute || 200;
      const isWordBound = options.wordBound || isAnsiWordBound;
      while (isWordBound(text[start])) start++;
      while (isWordBound(text[end])) end--;
      const normalizedText = `${text}
`;
      for (let i2 = start; i2 <= end; i2++) {
        if (isCJK(normalizedText[i2]) || !isWordBound(normalizedText[i2]) && (isWordBound(normalizedText[i2 + 1]) || isCJK(normalizedText[i2 + 1]))) {
          words++;
        }
        if (isCJK(normalizedText[i2])) {
          while (i2 <= end && (isPunctuation(normalizedText[i2 + 1]) || isWordBound(normalizedText[i2 + 1]))) {
            i2++;
          }
        }
      }
      const minutes = words / wordsPerMinute;
      const time = Math.round(minutes * 60 * 1e3);
      const displayed = Math.ceil(minutes.toFixed(2));
      return {
        text: displayed + " min read",
        minutes,
        time,
        words
      };
    }
    module.exports = readingTime2;
  }
});

// node_modules/reading-time/lib/stream.js
var require_stream = __commonJS({
  "node_modules/reading-time/lib/stream.js"(exports$1, module) {
    var readingTime2 = require_reading_time();
    var Transform = __require("stream").Transform;
    var util = __require("util");
    function ReadingTimeStream(options) {
      if (!(this instanceof ReadingTimeStream)) {
        return new ReadingTimeStream(options);
      }
      Transform.call(this, { objectMode: true });
      this.options = options || {};
      this.stats = {
        minutes: 0,
        time: 0,
        words: 0
      };
    }
    util.inherits(ReadingTimeStream, Transform);
    ReadingTimeStream.prototype._transform = function(chunk, encoding, callback) {
      const stats = readingTime2(chunk.toString(encoding), this.options);
      this.stats.minutes += stats.minutes;
      this.stats.time += stats.time;
      this.stats.words += stats.words;
      callback();
    };
    ReadingTimeStream.prototype._flush = function(callback) {
      this.stats.text = Math.ceil(this.stats.minutes.toFixed(2)) + " min read";
      this.push(this.stats);
      callback();
    };
    module.exports = ReadingTimeStream;
  }
});

// node_modules/reading-time/index.js
var require_reading_time2 = __commonJS({
  "node_modules/reading-time/index.js"(exports$1, module) {
    module.exports.default = module.exports = require_reading_time();
    module.exports.readingTimeStream = require_stream();
  }
});

// src/components/ContentMeta.tsx
var import_reading_time = __toESM(require_reading_time2());

// node_modules/@quartz-community/utils/dist/lang.js
function classNames(...classes) {
  return classes.filter(Boolean).join(" ");
}

// node_modules/@quartz-community/utils/dist/path.js
function simplifySlug(fp) {
  const res = stripSlashes(trimSuffix(fp, "index"), true);
  return res.length === 0 ? "/" : res;
}
function joinSegments(...args) {
  if (args.length === 0) {
    return "";
  }
  let joined = args.filter((segment) => segment !== "" && segment !== "/").map((segment) => stripSlashes(segment)).join("/");
  const first = args[0];
  const last = args[args.length - 1];
  if (first?.startsWith("/")) {
    joined = "/" + joined;
  }
  if (last?.endsWith("/")) {
    joined = joined + "/";
  }
  return joined;
}
function endsWith(s2, suffix) {
  return s2 === suffix || s2.endsWith("/" + suffix);
}
function trimSuffix(s2, suffix) {
  if (endsWith(s2, suffix)) {
    s2 = s2.slice(0, -suffix.length);
  }
  return s2;
}
function stripSlashes(s2, onlyStripPrefix) {
  if (s2.startsWith("/")) {
    s2 = s2.substring(1);
  }
  if (!onlyStripPrefix && s2.endsWith("/")) {
    s2 = s2.slice(0, -1);
  }
  return s2;
}
function pathToRoot(slug2) {
  let rootPath = slug2.split("/").filter((x2) => x2 !== "").slice(0, -1).map((_2) => "..").join("/");
  if (rootPath.length === 0) {
    rootPath = ".";
  }
  return rootPath;
}
function resolveRelative(current, target) {
  const res = joinSegments(pathToRoot(current), simplifySlug(target));
  return res;
}

// src/i18n/locales/en-US.ts
var en_US_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => {
        if (minutes === 1) {
          return "1 min read";
        }
        return `${minutes} min read`;
      }
    }
  }
};

// src/i18n/locales/ar-SA.ts
var ar_SA_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => minutes == 1 ? `\u062F\u0642\u064A\u0642\u0629 \u0623\u0648 \u0623\u0642\u0644 \u0644\u0644\u0642\u0631\u0627\u0621\u0629` : minutes == 2 ? `\u062F\u0642\u064A\u0642\u062A\u0627\u0646 \u0644\u0644\u0642\u0631\u0627\u0621\u0629` : `${minutes} \u062F\u0642\u0627\u0626\u0642 \u0644\u0644\u0642\u0631\u0627\u0621\u0629`
    }
  }
};

// src/i18n/locales/ca-ES.ts
var ca_ES_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `Es llegeix en ${minutes} min`
    }
  }
};

// src/i18n/locales/cs-CZ.ts
var cs_CZ_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min \u010Dten\xED`
    }
  }
};

// src/i18n/locales/de-DE.ts
var de_DE_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} Min. Lesezeit`
    }
  }
};

// src/i18n/locales/en-GB.ts
var en_GB_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min read`
    }
  }
};

// src/i18n/locales/es-ES.ts
var es_ES_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `Se lee en ${minutes} min`
    }
  }
};

// src/i18n/locales/fa-IR.ts
var fa_IR_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `\u0632\u0645\u0627\u0646 \u062A\u0642\u0631\u06CC\u0628\u06CC \u0645\u0637\u0627\u0644\u0639\u0647: ${minutes} \u062F\u0642\u06CC\u0642\u0647`
    }
  }
};

// src/i18n/locales/fi-FI.ts
var fi_FI_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min lukuaika`
    }
  }
};

// src/i18n/locales/fr-FR.ts
var fr_FR_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min de lecture`
    }
  }
};

// src/i18n/locales/he-IL.ts
var he_IL_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} \u05D3\u05E7\u05D5\u05EA \u05E7\u05E8\u05D9\u05D0\u05D4`
    }
  }
};

// src/i18n/locales/hu-HU.ts
var hu_HU_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} perces olvas\xE1s`
    }
  }
};

// src/i18n/locales/id-ID.ts
var id_ID_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} menit baca`
    }
  }
};

// src/i18n/locales/it-IT.ts
var it_IT_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => minutes === 1 ? "1 minuto" : `${minutes} minuti`
    }
  }
};

// src/i18n/locales/ja-JP.ts
var ja_JP_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min read`
    }
  }
};

// src/i18n/locales/kk-KZ.ts
var kk_KZ_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} \u043C\u0438\u043D \u043E\u049B\u0443`
    }
  }
};

// src/i18n/locales/ko-KR.ts
var ko_KR_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min read`
    }
  }
};

// src/i18n/locales/lt-LT.ts
var lt_LT_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min skaitymo`
    }
  }
};

// src/i18n/locales/nb-NO.ts
var nb_NO_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min lesning`
    }
  }
};

// src/i18n/locales/nl-NL.ts
var nl_NL_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => minutes === 1 ? "1 minuut leestijd" : `${minutes} minuten leestijd`
    }
  }
};

// src/i18n/locales/pl-PL.ts
var pl_PL_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} min. czytania `
    }
  }
};

// src/i18n/locales/pt-BR.ts
var pt_BR_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `Leitura de ${minutes} min`
    }
  }
};

// src/i18n/locales/ro-RO.ts
var ro_RO_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => minutes == 1 ? `lectur\u0103 de 1 minut` : `lectur\u0103 de ${minutes} minute`
    }
  }
};

// src/i18n/locales/ru-RU.ts
var ru_RU_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `\u0432\u0440\u0435\u043C\u044F \u0447\u0442\u0435\u043D\u0438\u044F ~${minutes} \u043C\u0438\u043D.`
    }
  }
};

// src/i18n/locales/th-TH.ts
var th_TH_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `\u0E2D\u0E48\u0E32\u0E19\u0E23\u0E32\u0E27 ${minutes} \u0E19\u0E32\u0E17\u0E35`
    }
  }
};

// src/i18n/locales/tr-TR.ts
var tr_TR_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} dakika okuma s\xFCresi`
    }
  }
};

// src/i18n/locales/uk-UA.ts
var uk_UA_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} \u0445\u0432 \u0447\u0438\u0442\u0430\u043D\u043D\u044F`
    }
  }
};

// src/i18n/locales/vi-VN.ts
var vi_VN_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes} ph\xFAt \u0111\u1ECDc`
    }
  }
};

// src/i18n/locales/zh-CN.ts
var zh_CN_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `${minutes}\u5206\u949F\u9605\u8BFB`
    }
  }
};

// src/i18n/locales/zh-TW.ts
var zh_TW_default = {
  components: {
    contentMeta: {
      readingTime: ({ minutes }) => `\u95B1\u8B80\u6642\u9593\u7D04 ${minutes} \u5206\u9418`
    }
  }
};

// src/i18n/index.ts
var locales = {
  "en-US": en_US_default,
  "ar-SA": ar_SA_default,
  "ca-ES": ca_ES_default,
  "cs-CZ": cs_CZ_default,
  "de-DE": de_DE_default,
  "en-GB": en_GB_default,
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

// node_modules/@quartz-community/utils/dist/date.js
function formatDate(d2, locale = "en-US") {
  return d2.toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "2-digit"
  });
}

// node_modules/@quartz-community/utils/dist/sort.js
function getDate(data) {
  const defaultDateType = data.defaultDateType;
  if (!defaultDateType) {
    return void 0;
  }
  const dates = data.dates;
  return dates?.[defaultDateType];
}
var l;
function S(n2) {
  return n2.children;
}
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

// src/util/date.tsx
function DateComponent({ date, locale }) {
  return /* @__PURE__ */ u2("time", { datetime: date.toISOString(), children: formatDate(date, locale) });
}

// src/components/styles/contentMeta.scss
var contentMeta_default = `@charset "UTF-8";
.content-meta {
  margin-top: 0;
  color: var(--darkgray);
  /* LOCI PATCH: the source line shows the full URL, which has no spaces to break at */
}
.content-meta a {
  overflow-wrap: anywhere;
}
.content-meta[show-comma=true] > *:not(:last-child) {
  margin-right: 8px;
}
.content-meta[show-comma=true] > *:not(:last-child)::after {
  content: ",";
}

/* LOCI PATCH: the note's standfirst \u2014 the \`description\` frontmatter, set as the
   line a reader takes the page's subject from, not as a table row. */
.note-description {
  margin: 0 0 0.3rem;
  font-size: 1.15rem;
  line-height: 1.45;
  color: var(--darkgray);
}

.note-aliases {
  margin: 0 0 0.3rem;
  font-size: 0.9rem;
  font-style: italic;
  color: var(--gray);
}

/* LOCI PATCH: shown only as the copy in the side panel's caption (vaultbrain.js) */
.note-date {
  display: none;
}`;

// src/components/ContentMeta.tsx
var defaultOptions = {
  showReadingTime: true,
  showComma: true
};
var ContentMeta_default = ((opts) => {
  const options = { ...defaultOptions, ...opts };
  function ContentMetadata({ cfg, fileData, displayClass }) {
    const text = fileData.text;
    if (text) {
      const segments = [];
      let dated;
      if (fileData.dates) {
        const locale = cfg.locale || "en-US";
        const defaultDateType = fileData.defaultDateType ?? cfg.defaultDateType;
        if (defaultDateType) {
          const dataWithDefaultDateType = {
            ...fileData,
            defaultDateType
          };
          const date = getDate(dataWithDefaultDateType);
          if (date) {
            dated = /* @__PURE__ */ u2(DateComponent, { date, locale });
          }
        }
      }
      if (options.showReadingTime) {
        const { minutes, words: _words } = (0, import_reading_time.default)(text);
        const locale = cfg.locale || "en-US";
        const i18nData = i18n(locale);
        const displayedTime = i18nData.components.contentMeta.readingTime({
          minutes: Math.ceil(minutes)
        });
        segments.push(/* @__PURE__ */ u2("span", { children: displayedTime }));
      }
      const sourceUrl = fileData.frontmatter?.url;
      if (typeof sourceUrl === "string" && sourceUrl.trim() !== "") {
        const href = sourceUrl.trim();
        segments.push(
          /* @__PURE__ */ u2("span", { children: [
            "source:",
            " ",
            /* @__PURE__ */ u2("a", { href, target: "_blank", rel: "noopener noreferrer", children: href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") })
          ] })
        );
      }
      const rawAuthor = fileData.frontmatter?.author;
      const authors = (Array.isArray(rawAuthor) ? rawAuthor : [rawAuthor]).filter((a2) => typeof a2 === "string").map(
        (a2) => a2.trim().replace(/^\[\[(.*)\]\]$/, "$1").split("|").pop().trim()
      ).filter((a2) => a2 !== "");
      if (authors.length > 0) {
        segments.push(/* @__PURE__ */ u2("span", { children: [
          "author: ",
          authors.join(", ")
        ] }));
      }
      const rawTags = fileData.frontmatter?.tags;
      const tags = (Array.isArray(rawTags) ? rawTags : [rawTags]).filter(
        (t2) => typeof t2 === "string" && t2.trim() !== "" && !/^quotes?(\/|$)/.test(t2)
      );
      if (tags.length > 0) {
        segments.push(
          /* @__PURE__ */ u2("span", { children: tags.map((tag, i2) => /* @__PURE__ */ u2(S, { children: [
            i2 > 0 ? " " : "",
            /* @__PURE__ */ u2(
              "a",
              {
                href: resolveRelative(fileData.slug, `tags/${tag}`),
                class: "internal tag-link",
                children: tag
              }
            )
          ] })) })
        );
      }
      const plain = (s2) => s2.trim().replace(/\[\[([^\]]*)\]\]/g, (_m, inner) => inner.split("|").pop().trim());
      const rawDescription = fileData.frontmatter?.description;
      const description = typeof rawDescription === "string" && rawDescription.trim() !== "" ? plain(rawDescription) : void 0;
      const rawAliases = fileData.frontmatter?.aliases;
      const aliases = (Array.isArray(rawAliases) ? rawAliases : [rawAliases]).filter((a2) => typeof a2 === "string" && a2.trim() !== "").map(plain);
      const [room = "", ...rest] = (fileData.slug ?? "").split("/");
      const plaque = rest.length > 0 && room !== "tags" && rest.join("/") !== "index";
      return /* @__PURE__ */ u2(S, { children: [
        plaque && /* @__PURE__ */ u2(
          "p",
          {
            class: classNames(displayClass, "room-plaque"),
            "data-room": room,
            "data-topics": (fileData.topics ?? []).join(" ") || void 0,
            children: /* @__PURE__ */ u2("a", { href: resolveRelative(fileData.slug, `${room}/`), children: room.replace(/-/g, " ") })
          }
        ),
        description && /* @__PURE__ */ u2("p", { class: classNames(displayClass, "note-description"), children: description }),
        aliases.length > 0 && /* @__PURE__ */ u2("p", { class: classNames(displayClass, "note-aliases"), children: [
          "also known as ",
          aliases.join(", ")
        ] }),
        segments.length > 0 && /* @__PURE__ */ u2("p", { "show-comma": options.showComma, class: classNames(displayClass, "content-meta"), children: segments }),
        dated && /* @__PURE__ */ u2("p", { class: "note-date", children: dated })
      ] });
    } else {
      return null;
    }
  }
  ContentMetadata.css = contentMeta_default;
  return ContentMetadata;
});
/*! Bundled license information:

reading-time/lib/reading-time.js:
reading-time/lib/stream.js:
  (*!
   * reading-time
   * Copyright (c) Nicolas Gryman <ngryman@gmail.com>
   * MIT Licensed
   *)
*/

export { ContentMeta_default as ContentMeta };
//# sourceMappingURL=index.js.map
//# sourceMappingURL=index.js.map