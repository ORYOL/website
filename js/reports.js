/* =====================================================================
   REPORTS.JS  -  builds the Reports page.

   It reads the list of reports from reports/list.js, then:
   - works out each report's file type from its file name (.pdf, .docx ...)
   - lets visitors filter by a FROM/TO date period (two calendar pickers)
     and file type, and order by date and time
   - shows 10 reports per page and creates the page buttons by itself
   - shows each report as a preview frame with a small box underneath
     (date + time, file type, name). Selecting the frame opens the file.

   Reports/list.js lines look like ["25.11.2026 14:30", "Name.pdf"]; the
   time is optional (no time = 00:00). You never edit this file.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- constants -------------------------------------------------- */
  var PER_PAGE = 10;                       // reports shown per page
  var FOLDER = "../reports/";              // where the files are, seen from intelligence/reports.html
  var IMAGES = ["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"];   // shown as a picture
  var FRAMES = ["pdf", "txt"];             // shown in a small viewer; other types show their file type

  /* ---------- elements --------------------------------------------------- */
  var listEl = document.getElementById("report-list");
  var pagerEl = document.getElementById("report-pager");
  var statusEl = document.getElementById("report-status");
  var filtersEl = document.getElementById("report-filters");
  var timeEl = document.getElementById("filter-time");       // the "Time" label wrapping the pickers
  var typeEl = document.getElementById("filter-type");
  var orderEl = document.getElementById("filter-order");
  var searchEl = document.getElementById("filter-search");
  var suggestEl = document.getElementById("search-suggestions");
  if (!listEl) return;

  /* ---------- state ------------------------------------------------------ */
  var state = { from: null, to: null, type: "", order: "newest", page: 1, search: "", level: "" };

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

  /* =====================================================================
     1. PARSING  -  one line of reports/list.js becomes a report object
     ===================================================================== */

  // A level may be written as "01".."04", or as 1..4. Anything else = no level.
  function parseLevel(value) {
    var text = String(value == null ? "" : value).trim();
    var n = +text;
    if (!(n >= 1 && n <= 4) || text === "") return "";
    return pad(n);
  }

  // ["25.11.2026 14:30", "Name.pdf", "03"] (the level is optional) -> report object.
  // Returns null for lines that are not valid, so one bad line cannot break
  // the others.
  function parse(entry) {
    if (!entry) return null;
    var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(String(entry[0]).trim());
    var file = String(entry[1] || "").trim();
    if (!m || !file) return null;
    var day = +m[1], month = +m[2], year = +m[3];
    var hours = m[4] ? Math.min(+m[4], 23) : 0;      // clamp, never roll into the next day
    var minutes = m[5] ? Math.min(+m[5], 59) : 0;
    var date = new Date(year, month - 1, day, hours, minutes);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    var dot = file.lastIndexOf(".");
    return {
      file: file,
      name: dot > 0 ? file.slice(0, dot) : file,                       // full name without the extension
      type: dot > 0 ? file.slice(dot + 1).toLowerCase() : "",          // file type found from the extension
      level: parseLevel(entry[2]),                                     // "01".."04", or ""
      time: date.getTime(),
      date: pad(day) + "." + pad(month) + "." + year,
      clock: pad(hours) + ":" + pad(minutes),                          // 24-hour clock
      iso: year + "-" + pad(month) + "-" + pad(day) + "T" + pad(hours) + ":" + pad(minutes),
      day: year + "-" + pad(month) + "-" + pad(day)                    // yyyy-mm-dd, for the date pickers
    };
  }

  var reports = [];
  var source = typeof REPORTS === "undefined" ? [] : REPORTS;
  for (var i = 0; i < source.length; i++) {
    var report = parse(source[i]);
    if (report) reports.push(report);
    else if (window.console) console.warn("reports/list.js: entry " + (i + 1) + " is not [\"dd.mm.yyyy hh:mm\", \"File name.ext\"] (time optional)");
  }

  /* =====================================================================
     2. FILTERS  -  exact date, or From/To period behind a checkbox
     ===================================================================== */

  // Keep the existing date field and filtering contract; only the popup is custom.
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
    var reportYears = reports.map(function (r) { return new Date(r.time).getFullYear(); });
    var year = column("Year", Math.min(1900, currentYear - 100, Math.min.apply(null, reportYears)),
      Math.max(currentYear + 20, Math.max.apply(null, reportYears)));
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

  function buildTimeFilter() {
    var label = timeEl.closest("label") || timeEl.parentElement;   // the "Time" <label>
    var text = "";
    var span = label ? label.querySelector("span") : null;
    if (span) text = span.textContent;                           // keeps the translated "Time" word

    var exact = dayPicker("filter-day", text);
    exact.box.classList.add("exact");
    var from = dayPicker("filter-from", text + " — from");
    from.text.placeholder = "From dd.mm.yyyy";
    var to = dayPicker("filter-to", text + " — to");
    to.text.placeholder = "To dd.mm.yyyy";
    // Report levels: the box itself is in the page (filter-level).
    var levelSelect = document.getElementById("filter-level");
    if (levelSelect) {
      fillOptions(levelSelect, [
        { value: "01", label: say("ui.level_01", "01 — Routine") },
        { value: "02", label: say("ui.level_02", "02 — Noteworthy") },
        { value: "03", label: say("ui.level_03", "03 — Significant") },
        { value: "04", label: say("ui.level_04", "04 — Critical") }
      ]);
      levelSelect.addEventListener("change", function () {
        state.level = levelSelect.value;
        state.page = 1;
        render();
      });
    }

    // The small box: checked = pick a period From/To, unchecked = one exact day.
    var rangeWrap = make("span", "rangecheck");
    var rangeBox = make("input");
    rangeBox.type = "checkbox"; rangeBox.id = "filter-range";
    var rangeText = make("span", "", say("ui.period", "From–To period"));
    rangeWrap.appendChild(rangeBox);
    rangeWrap.appendChild(rangeText);
    // Both boxes live inside the big "Time" <label>: a click on anything except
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
    var manualLabel = make("span", "", "Type date manually");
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
    if (span) {
      span.appendChild(manualWrap);
      span.appendChild(rangeWrap);
    }
    label.insertBefore(holder, timeEl);
    label.removeChild(timeEl);               // the old year drop-down is no longer used

    function applyMode() {
      var ranged = rangeBox.checked;
      holder.className = "timefilter" + (ranged ? " ranged" : "");
      state.from = null; state.to = null;
      exact.text.value = ""; exact.picker.value = "";
      from.text.value = ""; from.picker.value = "";
      to.text.value = ""; to.picker.value = "";
      state.page = 1; render();
    }
    function dayInput(input, endOfDay) {
      input.addEventListener("input", function () {
        var iso = displayToIso(this.value);
        var ms = iso ? new Date(iso + (endOfDay ? "T23:59:59" : "T00:00:00")).getTime() : null;
        if (endOfDay) state.to = ms; else state.from = ms;
        state.page = 1; render();
      });
    }
    exact.text.addEventListener("input", function () {
      var iso = displayToIso(this.value);
      state.from = iso ? new Date(iso + "T00:00:00").getTime() : null;   // the whole day
      state.to = iso ? new Date(iso + "T23:59:59").getTime() : null;
      state.page = 1; render();
    });
    dayInput(from.text, false);
    dayInput(to.text, true);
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

  typeEl.addEventListener("change", function () { state.type = typeEl.value; state.page = 1; render(); });
  orderEl.addEventListener("change", function () { state.order = orderEl.value; state.page = 1; render(); });

  // Fill the "File type" list with what actually exists.
  function unique(values) {
    var seen = {}, result = [];
    for (var k = 0; k < values.length; k++) if (!seen[values[k]]) { seen[values[k]] = true; result.push(values[k]); }
    return result;
  }
  function fillOptions(select, values) {
    for (var v = 0; v < values.length; v++) {
      var option = make("option", "", values[v].label);
      option.value = values[v].value;
      select.appendChild(option);
    }
  }
  var types = unique(reports.map(function (r) { return r.type; })).sort();
  fillOptions(typeEl, types.map(function (t) { return { value: t, label: (t || "file").toUpperCase() }; }));

  /* ---------- name search with suggestions -------------------------------- */
  var SUGGEST_STEP = 5;                    // suggestions shown at a time
  var suggestShown = SUGGEST_STEP;

  // The matching file names, each once, in list order.
  function matchingNames() {
    var needle = searchEl.value.trim().toLowerCase();
    if (!needle) return [];
    var seen = {}, out = [];
    for (var i = 0; i < reports.length; i++) {
      var name = reports[i].name;
      if (!seen[name] && name.toLowerCase().indexOf(needle) >= 0) { seen[name] = true; out.push(name); }
    }
    return out;
  }

  function hideSuggestions() { suggestEl.hidden = true; suggestEl.innerHTML = ""; suggestShown = SUGGEST_STEP; }

  function showSuggestions() {
    var names = matchingNames();
    suggestEl.innerHTML = "";
    if (!names.length) { hideSuggestions(); return; }

    var more = Math.min(suggestShown, names.length);
    for (var i = 0; i < more; i++) {
      var button = make("button", "suggest", names[i]);
      button.type = "button";
      button.addEventListener("click", function () {
        searchEl.value = this.textContent;
        searchEl.dispatchEvent(new Event("input"));
        hideSuggestions();
      });
      suggestEl.appendChild(button);
    }
    if (names.length > suggestShown) {
      var moreButton = make("button", "suggest-more", "Show more");
      moreButton.type = "button";
      // keep the panel open when the pointer presses this button
      moreButton.addEventListener("mousedown", function (event) { event.preventDefault(); });
      moreButton.addEventListener("click", function () { suggestShown += SUGGEST_STEP; showSuggestions(); });
      suggestEl.appendChild(moreButton);
    }
    suggestEl.hidden = false;
  }

  searchEl.addEventListener("input", function () {
    state.search = this.value;
    state.page = 1;
    render();
    suggestShown = SUGGEST_STEP;
    showSuggestions();
  });
  searchEl.addEventListener("focus", showSuggestions);
  searchEl.addEventListener("blur", function (event) {
    // stay open when the focus moves onto a suggestion
    if (!suggestEl.contains(event.relatedTarget)) setTimeout(hideSuggestions, 150);
  });

  /* =====================================================================
     3. FILTERING AND ORDERING
     ===================================================================== */

  // The reports that match the current filters, in order.
  function visible() {
    var needle = state.search.toLowerCase();
    var shown = reports.filter(function (r) {
      if (state.from !== null && r.time < state.from) return false;
      if (state.to !== null && r.time > state.to) return false;
      if (state.type && r.type !== state.type) return false;
      if (state.level && r.level !== state.level) return false;
      if (needle && r.file.toLowerCase().indexOf(needle) < 0) return false;
      return true;
    });
    shown.sort(function (a, b) {
      return state.order === "oldest" ? a.time - b.time : b.time - a.time;
    });
    return shown;
  }

  /* =====================================================================
     4. ONE REPORT CARD  -  preview frame, then date + time, type, name
     ===================================================================== */

  function card(r) {
    var url = FOLDER + encodeURIComponent(r.file);
    var item = make("li", "report");
    var frame = make("div", "frame");
    if (r.level) frame.className = "frame level-" + r.level;   // colour of the level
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
    var when = make("time", "", r.date + " " + r.clock);   // e.g. 25.11.2026 14:30
    when.setAttribute("datetime", r.iso);
    line.appendChild(when);
    line.appendChild(make("span", "type", (r.type || "file").toUpperCase()));
    if (r.level) line.appendChild(make("span", "level level-" + r.level, r.level));
    meta.appendChild(line);
    meta.appendChild(make("p", "title", r.name));

    item.appendChild(frame);
    item.appendChild(meta);
    return item;
  }

  /* =====================================================================
     5. PAGES  -  10 reports per page, page buttons made by themselves
     ===================================================================== */

  function pageButton(label, page, extra) {
    var button = make("button", "", label);
    button.type = "button";
    if (extra && extra.current) button.setAttribute("aria-current", "page");
    if (extra && extra.disabled) button.disabled = true;
    if (extra && extra.aria) button.setAttribute("aria-label", extra.aria);
    button.addEventListener("click", function () { state.page = page; render(true); });
    return button;
  }

  function render(scroll) {
    var shown = visible();
    var pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
    if (state.page > pages) state.page = pages;

    listEl.innerHTML = ""; pagerEl.innerHTML = "";
    var first = (state.page - 1) * PER_PAGE;
    var slice = shown.slice(first, first + PER_PAGE);
    for (var n = 0; n < slice.length; n++) listEl.appendChild(card(slice[n]));

    if (!reports.length) statusEl.textContent = say("ui.empty", "No reports have been published yet.");
    else if (!shown.length) statusEl.textContent = say("ui.none", "No reports match your selection.");
    else statusEl.textContent = "";

    if (pages > 1) {
      pagerEl.appendChild(pageButton(say("ui.prev", "Previous"), state.page - 1, { disabled: state.page === 1 }));
      for (var p = 1; p <= pages; p++) {
        pagerEl.appendChild(pageButton(String(p), p, { current: p === state.page, aria: say("ui.page_n", "Page {n}").replace("{n}", p) }));
      }
      pagerEl.appendChild(pageButton(say("ui.next", "Next"), state.page + 1, { disabled: state.page === pages }));
    }
    if (scroll) document.getElementById("reports").scrollIntoView();
  }

  if (!reports.length) filtersEl.hidden = true;
  render();
})();
