/* =====================================================================
   TERMS.JS  -  shows the terms documents on the Value certificates page.

   It reads the list of terms from terms/list.js, then:
   - shows ONE date field, the same calendar selector as on the documents
     and reports pages: pick a day from the popup calendar, or switch it to
     a From–To period behind a checkbox, or type a date by hand. Nothing is
     shown until a date (or period) is picked, except the terms that are
     active right now, which always show at first.
   - picking an exact date shows the terms whose period contains that date
     (the newest matching terms win). A From–To period shows every terms
     whose period overlaps the picked period, side by side.
   - shows each document as a preview frame with a small box underneath
     (period, file type, name, and a green "ACTIVE" or red "NOT ACTIVE"
     mark from the list). Selecting the frame opens the file.
   - no other filters, no search, no pages.

   Terms/list.js lines look like
   ["01.01.2026-31.12.2026", "Name.pdf", "true"] — the state may also be
   "false". You never edit this file.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- constants -------------------------------------------------- */
  var FOLDER = typeof TERMS_FOLDER === "undefined" ? "terms/" : TERMS_FOLDER;   // where the files are
  var IMAGES = ["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"];   // shown as a picture
  var FRAMES = ["pdf", "txt"];             // shown in a small viewer; other types show their file type
  var MS_DAY = 24 * 60 * 60 * 1000;

  /* ---------- elements --------------------------------------------------- */
  var filterEl = document.getElementById("terms-filters");
  var timeLabel = document.getElementById("terms-time-label");
  var statusEl = document.getElementById("terms-status");
  var holderEl = document.getElementById("terms-holder");
  if (!holderEl) return;

  /* ---------- small helpers ---------------------------------------------- */
  function say(key, english) {
    return typeof translate === "function" ? translate(key, english) : english;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  // Start of a day (local time), from "yyyy-mm-dd".
  function dayStart(iso) {
    var p = iso.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]).getTime();
  }
  // End of a day (local time), from "yyyy-mm-dd".
  function dayEnd(iso) {
    return dayStart(iso) + MS_DAY - 1;
  }
  // Start of a day, from "dd.mm.yyyy".
  function dmyStart(dmy) {
    var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(dmy.trim());
    return m ? dayStart(m[3] + "-" + pad(+m[2]) + "-" + pad(+m[1])) : null;
  }
  // End of a day, from "dd.mm.yyyy".
  function dmyEnd(dmy) {
    var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(dmy.trim());
    return m ? dayEnd(m[3] + "-" + pad(+m[2]) + "-" + pad(+m[1])) : null;
  }

  /* =====================================================================
     1. PARSING  -  one line of terms/list.js becomes a terms object
     ===================================================================== */

  // ["01.01.2026-31.12.2026", "Name.pdf", "true"] -> terms object.
  // Returns null for lines that are not valid, so one bad line cannot break
  // the others.
  function parse(entry) {
    if (!entry) return null;
    var period = String(entry[0] || "").trim();
    var file = String(entry[1] || "").trim();
    var state = String(entry[2] == null ? "" : entry[2]).trim().toLowerCase();
    var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})-(?:(\d{1,2})\.(\d{1,2})\.(\d{4})|today)$/i.exec(period);
    if (!m || !file) return null;

    var fromDay = pad(+m[1]) + "." + pad(+m[2]) + "." + m[3];
    var from = dmyStart(fromDay);
    var toDay, to;
    if (!m[6]) {                                     // "...-today": open period up to now
      toDay = "today";
      to = Infinity;                                 // always reaches the current day and beyond
    } else {
      toDay = pad(+m[4]) + "." + pad(+m[5]) + "." + m[6];
      to = dmyEnd(toDay);
      if (to < from) return null;                    // a period must go forward
    }
    if (state !== "true" && state !== "false") return null;

    var dot = file.lastIndexOf(".");
    return {
      file: file,
      name: dot > 0 ? file.slice(0, dot) : file,     // full name without the extension
      type: dot > 0 ? file.slice(dot + 1).toLowerCase() : "",
      from: from, fromDay: fromDay,
      to: to, toDay: toDay,
      period: fromDay + " – " + toDay,               // shown on the card
      active: state === "true",
      // Does this terms document contain the given day (yyyy-mm-dd)?
      covers: function (iso) {
        var t = dayStart(iso);
        return t >= this.from && t <= this.to;
      },
      // Does this terms document overlap the given period (both ms)?
      overlaps: function (a, b) {
        return this.from <= b && this.to >= a;
      }
    };
  }

  var terms = [];
  var source = typeof TERMS === "undefined" ? [] : TERMS;
  for (var i = 0; i < source.length; i++) {
    var term = parse(source[i]);
    if (term) terms.push(term);
    else if (window.console) console.warn('terms/list.js: entry ' + (i + 1) + ' is not ["dd.mm.yyyy-dd.mm.yyyy|today", "File name.ext", "true|false"]');
  }
  // Newest period first (by its start), so the newest match wins.
  terms.sort(function (a, b) { return b.from - a.from; });

  /* =====================================================================
     2. ONE TERMS CARD  -  preview frame, then period, type, name, state
     ===================================================================== */

  function card(r) {
    var url = FOLDER + encodeURIComponent(r.file);
    var item = make("li", "report");
    var frame = make("div", "frame");
    frame.className = "frame " + (r.active ? "active-yes" : "active-no");
    var sheet = make("div", "sheet");

    if (IMAGES.indexOf(r.type) >= 0) {
      var picture = make("img");
      picture.src = url; picture.alt = ""; picture.loading = "lazy";
      sheet.appendChild(picture);
    } else if (FRAMES.indexOf(r.type) >= 0) {
      // The browser's own viewer shows the file inside the frame.
      var viewer = make("iframe");
      viewer.src = url + (r.type === "pdf" ? "#page=1&zoom=page-width&navpanes=0&scrollbar=0&view=FitH" : "");
      viewer.title = r.name; viewer.loading = "lazy"; viewer.tabIndex = -1;
      sheet.appendChild(viewer);
    } else {
      sheet.className = "sheet plain";
      sheet.appendChild(make("span", "typemark", (r.type || "file").toUpperCase()));
    }
    var open = make("a", "open");
    open.href = url; open.target = "_blank"; open.rel = "noopener";
    open.setAttribute("aria-label", r.name);
    frame.appendChild(sheet);
    frame.appendChild(open);

    var meta = make("div", "meta");
    var line = make("p", "when");
    line.appendChild(make("time", "", r.period));          // e.g. 01.01.2026 – 31.12.2026
    line.appendChild(make("span", "type", (r.type || "file").toUpperCase()));
    var state = make("span", "level level-" + (r.active ? "active" : "inactive"),
      say(r.active ? "terms.active" : "terms.inactive", r.active ? "ACTIVE" : "NOT ACTIVE"));
    line.appendChild(state);
    meta.appendChild(line);
    meta.appendChild(make("p", "title", r.name));

    item.appendChild(frame);
    item.appendChild(meta);
    return item;
  }

  /* =====================================================================
     3. THE DATE FIELD  -  the same calendar selector as documents/reports
     ===================================================================== */

  function dayPicker(id, ariaText) {
    var box = make("span", "daypicker");
    var text = make("input", "daypicker-text");
    text.type = "text"; text.id = id;
    text.setAttribute("aria-label", ariaText);
    text.placeholder = "dd.mm.yyyy";

    // Retain the value holder used when switching exact/range modes.
    var picker = make("input");
    picker.type = "hidden";
    var popup = make("span", "date-popup");
    popup.hidden = true;
    popup.setAttribute("role", "dialog");
    popup.setAttribute("aria-label", ariaText);
    text.setAttribute("aria-haspopup", "dialog");
    text.setAttribute("aria-expanded", "false");
    text.readOnly = true;                  // selector mode is the default
    function column(label, first, last) {
      var wrapper = make("span", "date-column");
      wrapper.appendChild(make("span", "", label));
      var select = make("select");
      select.size = 7;
      select.setAttribute("aria-label", label);
      for (var n = first; n <= last; n++) {
        var option = make("option", "", n < 100 ? pad(n) : String(n));
        option.value = n;
        select.appendChild(option);
      }
      wrapper.appendChild(select);
      popup.appendChild(wrapper);
      return select;
    }
    var day = column("Day", 1, 31);
    var month = column("Month", 1, 12);
    var currentYear = new Date().getFullYear();
    var termYears = terms.map(function (r) { return new Date(r.from).getFullYear(); });
    var year = column("Year", Math.min(1900, currentYear - 100, Math.min.apply(null, termYears)),
      Math.max(currentYear + 20, Math.max.apply(null, termYears)));
    var error = make("span", "date-error");
    error.setAttribute("role", "status");
    popup.appendChild(error);
    var actions = make("span", "date-actions");
    var apply = make("button", "", "Apply");
    var clear = make("button", "", "Clear");
    apply.type = clear.type = "button";
    actions.appendChild(clear);
    actions.appendChild(apply);
    popup.appendChild(actions);

    function close() {
      popup.hidden = true;
      text.setAttribute("aria-expanded", "false");
    }
    function open() {
      var iso = displayToIso(text.value);
      var date = iso ? new Date(iso + "T12:00:00") : new Date();
      day.value = date.getDate();
      month.value = date.getMonth() + 1;
      year.value = date.getFullYear();
      error.textContent = "";
      popup.hidden = false;
      text.setAttribute("aria-expanded", "true");
    }
    text.addEventListener("click", function () {
      if (text.readOnly) open();
    });
    text.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") { event.preventDefault(); open(); day.focus(); }
    });
    popup.addEventListener("click", function (event) { event.stopPropagation(); });
    box.addEventListener("keydown", function (event) {
      if (event.key === "Escape") { close(); text.focus(); }
    });
    document.addEventListener("click", function (event) {
      if (!box.contains(event.target)) close();
    });
    apply.addEventListener("click", function () {
      var value = pad(+day.value) + "." + pad(+month.value) + "." + year.value;
      if (!displayToIso(value)) {
        error.textContent = "This date does not exist. Choose another day, month or year.";
        return;
      }
      text.value = value;
      text.dispatchEvent(new Event("input"));
      close();
      text.focus();
    });
    clear.addEventListener("click", function () {
      text.value = "";
      text.dispatchEvent(new Event("input"));
      close();
      text.focus();
    });
    text.addEventListener("input", function () {
      picker.value = displayToIso(text.value);
    });

    box.appendChild(picker);
    box.appendChild(text);
    box.appendChild(popup);
    return {
      box: box,
      text: text,
      picker: picker,
      setManual: function (enabled) {
        text.readOnly = !enabled;
        if (enabled) close();
      }
    };
  }

  // "yyyy-mm-dd" -> "dd.mm.yyyy"
  function isoToDisplay(iso) {
    var p = iso.split("-");
    return p[2] + "." + p[1] + "." + p[0];
  }
  // "dd.mm.yyyy" (typed) -> "yyyy-mm-dd" for the picker, or ""
  function displayToIso(value) {
    var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value.trim());
    if (!m) return "";
    var day = +m[1], month = +m[2], year = +m[3];
    var date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return "";
    return year + "-" + pad(month) + "-" + pad(day);
  }

  /* ---------- state, then the filter UI ----------------------------------- */
  var state = { exact: null, from: null, to: null };   // ms timestamps, null = not picked

  function buildTimeFilter() {
    var label = timeLabel;
    var span = label.querySelector("span") || label;   // keeps the translated "Date" word
    var text = span.textContent;

    var exact = dayPicker("terms-day", text);
    exact.box.classList.add("exact");
    var from = dayPicker("terms-from", text + " — from");
    from.text.placeholder = "From dd.mm.yyyy";
    var to = dayPicker("terms-to", text + " — to");
    to.text.placeholder = "To dd.mm.yyyy";

    // The small box: checked = pick a period From/To, unchecked = one exact day.
    var rangeWrap = make("span", "rangecheck");
    var rangeBox = make("input");
    rangeBox.type = "checkbox"; rangeBox.id = "terms-range";
    var rangeText = make("span", "", say("ui.period", "From–To period"));
    rangeWrap.appendChild(rangeBox);
    rangeWrap.appendChild(rangeText);
    // Both boxes live inside the big "Date" <label>: a click on anything except
    // the box itself must not reach that label (it would toggle the box).
    rangeWrap.addEventListener("click", function (event) {
      if (event.target !== rangeBox) event.preventDefault();
      event.stopPropagation();
    });

    // Manual entry is a separate mode for the date field, above the From–To toggle.
    // A plain span (not a <label>): only the box itself can be clicked.
    var manualWrap = make("span", "manual-date-toggle");
    var manualBox = make("input");
    manualBox.type = "checkbox";
    var manualLabel = make("span", "", say("ui.manual_date", "Type date manually"));
    manualWrap.appendChild(manualBox);
    manualWrap.appendChild(manualLabel);
    manualWrap.addEventListener("click", function (event) {
      if (event.target !== manualBox) event.preventDefault();
      event.stopPropagation();
    });

    var range = make("span", "rangewrap");
    range.appendChild(from.box);
    range.appendChild(to.box);

    var holder = make("span", "timefilter");
    holder.appendChild(exact.box);
    holder.appendChild(range);
    label.appendChild(holder);
    span.appendChild(manualWrap);          // both toggles live inside the "Date" span
    span.appendChild(rangeWrap);

    function applyMode() {
      var ranged = rangeBox.checked;
      holder.className = "timefilter" + (ranged ? " ranged" : "");
      state.exact = null; state.from = null; state.to = null;
      exact.text.value = ""; exact.picker.value = "";
      from.text.value = ""; from.picker.value = "";
      to.text.value = ""; to.picker.value = "";
      render();
    }
    function dayInput(input, which) {
      input.addEventListener("input", function () {
        var dmy = this.value;
        var start = dmyStart(dmy);
        var end = dmyEnd(dmy);
        if (which === "exact") { state.exact = start; state.from = null; state.to = null; }
        else if (which === "from") { state.exact = null; state.from = start; }
        else { state.exact = null; state.to = end; }
        render();
      });
    }
    dayInput(exact.text, "exact");
    dayInput(from.text, "from");
    dayInput(to.text, "to");
    manualBox.addEventListener("change", function () {
      var enabled = manualBox.checked;
      if (rangeBox.checked) {
        from.setManual(enabled);
        to.setManual(enabled);
      } else {
        exact.setManual(enabled);
      }
    });
    rangeBox.addEventListener("change", function () {
      applyMode();
      var enabled = manualBox.checked;
      exact.setManual(false);
      from.setManual(enabled);
      to.setManual(enabled);
    });

    return { exact: exact, from: from, to: to };
  }

  buildTimeFilter();

  /* =====================================================================
     4. RENDERING  -  which terms to show for the current selection
     ===================================================================== */

  function render() {
    holderEl.innerHTML = "";
    var now = Date.now();

    // Nothing picked: show the terms that are active right now (newest first).
    if (state.exact === null && state.from === null && state.to === null) {
      var current = terms.filter(function (r) { return r.from <= now && now <= r.to; });
      if (!current.length) { statusEl.textContent = ""; return; }
      for (var k = 0; k < current.length; k++) holderEl.appendChild(card(current[k]));
      statusEl.textContent = "";
      return;
    }

    // One exact day picked: the newest terms whose period contains the day.
    if (state.exact !== null) {
      var match = null;
      for (var i = 0; i < terms.length; i++) {
        if (terms[i].from <= state.exact && state.exact <= terms[i].to) { match = terms[i]; break; }
      }
      if (!match) {
        statusEl.textContent = say("terms.none", "No terms are valid for this date.");
        return;
      }
      statusEl.textContent = "";
      holderEl.appendChild(card(match));
      return;
    }

    // A From–To period picked: every terms whose period overlaps it,
    // newest first, laid out side by side by the grid.
    if (state.from !== null || state.to !== null) {
      var from = state.from === null ? -Infinity : state.from;
      var to = state.to === null ? Infinity : state.to;
      if (state.from !== null && state.to !== null && state.to < state.from) {
        statusEl.textContent = say("terms.none", "No terms are valid for this date.");
        return;
      }
      var found = terms.filter(function (r) { return r.overlaps(from, to); });
      if (!found.length) {
        statusEl.textContent = say("terms.none", "No terms are valid for this date.");
        return;
      }
      statusEl.textContent = "";
      for (var n = 0; n < found.length; n++) holderEl.appendChild(card(found[n]));
      return;
    }
  }

  render();
})();
