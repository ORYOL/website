/* =====================================================================
   I18N.JS  -  applies the language chosen in the address bar (?lang=fr).
   You normally never need to edit this file: edit translations.js.

   What it does:
   1. reads ?lang=xx from the address (English if missing or unknown)
   2. sets the page language and, for Arabic, the right-to-left direction
   3. replaces the text of every element marked data-t="key" with the
      translation from translations.js (no translation: English stays)
   4. marks the current language in the language bar
   5. adds ?lang=xx to links inside the site so the language is kept
   Other scripts (reports.js) can call translate("key", "English text").
   ===================================================================== */
(function () {
  var LANGUAGES = ["en", "fr", "es", "ru", "zh", "ar"];
  var texts = typeof TRANSLATIONS === "undefined" ? {} : TRANSLATIONS;

  // 1 + 2: language and direction
  var wanted = new URLSearchParams(window.location.search).get("lang");
  var lang = LANGUAGES.indexOf(wanted) >= 0 ? wanted : "en";
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

  // translate("ui.empty", "English text") gives the text in the page language
  window.translate = function (key, english) {
    var entry = texts[key];
    return (entry && entry[lang]) || english;
  };

  // 3: translate text (or, with data-t-attr="alt", an attribute)
  var items = document.querySelectorAll("[data-t]");
  for (var i = 0; i < items.length; i++) {
    var entry = texts[items[i].getAttribute("data-t")];
    var translation = entry && entry[lang];
    if (!translation) continue;
    var attribute = items[i].getAttribute("data-t-attr");
    if (attribute) {
      items[i].setAttribute(attribute, translation);
    } else {
      items[i].textContent = translation;
    }
  }

  // 4: highlight the current language
  var flags = document.querySelectorAll("a[data-lang]");
  for (var j = 0; j < flags.length; j++) {
    if (flags[j].getAttribute("data-lang") === lang) flags[j].setAttribute("aria-current", "true");
  }

  // 5: keep the language when following links inside the site
  if (lang === "en") return;
  var links = document.querySelectorAll("a[href]");
  for (var k = 0; k < links.length; k++) {
    var href = links[k].getAttribute("href");
    var external = /^(#|\?|[a-z][a-z0-9+.-]*:)/i.test(href);   // #anchor, ?query, https:, mailto: ...
    if (!external) links[k].setAttribute("href", href + "?lang=" + lang);
  }
})();
