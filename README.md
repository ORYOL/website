# ORYOL website: selector + 2 sites, 6 languages

Plain HTML, one CSS file and a few small scripts. Nothing to build or install:
open `index.html` in a browser, or upload the folder to any web host.

## Files
```
index.html                 selector page: choose ORYOL or ORYOL INTELLIGENCE
main/                      ORYOL: index, certificates, issuing, about, contact
intelligence/              ORYOL INTELLIGENCE: index, services, reports, about, contact
reports/                   put the report files here
reports/list.js            the list of published reports (you edit this)
css/style.css              colours and layout (section 1 at the top = company colours)
js/translations.js         THE LOCALIZATION FILE: every non-English text, one line per text
js/i18n.js                 applies the language (normally never edited)
js/reports.js              builds the Reports page (normally never edited)
img/logo.svg               the logo (used everywhere, directly on the navy)
img/flags/                 the six flags
```

## Publishing a report
1. Copy the file into the `reports/` folder.
2. Add one line to `reports/list.js`, with the date, the time and the FULL file name:
   `["16.11.2026 14:30", "Market overview Q4.pdf"],`
3. Save. That is all.

The page finds the file type from the ending of the file name, sorts the reports by date and time,
lets visitors pick a day or a From/To period and a file type, shows 10 reports per page, and creates
the page buttons by itself when there are more than 10.
To remove a report, delete its line (and the file).

Each report is shown as a preview frame with a small box under it (date and time, file type, name).
Selecting the frame opens the file. PDF, picture (png, jpg, gif, webp, svg) and txt files show a real
preview in the frame. Other types (docx, xlsx, pptx ...) show their file type in the frame, because
browsers cannot display them; export them to PDF if you want a preview.

## How languages work
There is ONE page per page, not one per language. The flags in the language bar link to the same page
with `?lang=fr` (and so on); `i18n.js` then swaps the text for the matching line in `translations.js`.
The chosen language is kept while the visitor clicks around. Arabic switches to right-to-left by itself.
Without JavaScript the site shows English.

* **English** is written directly in the HTML.
* **Other languages** are in `js/translations.js`, one line per text:
  `"main.home.hero_title": { fr: "...", es: "...", ru: "...", zh: "...", ar: "..." },`
  The key is the `data-t="..."` attribute of the element in the HTML.
  A language left as `""` shows the English text.
* To change a text: edit the English in the HTML and the other languages in `translations.js`.

## Things that still need your details
The address, phone number, email address and opening hours are bracketed placeholders such as
`[Address]` (in `contact.html` and in the footer of both sites). Replace them in the HTML and in
`translations.js` (keys `main.contact.address`, `intelligence.contact.phone`, ...).
The contact form does nothing until you put your form service address in its `action`.

## Other things you may want to change
| What | Where |
|---|---|
| Colours, fonts, widths | `css/style.css`, section 1 |
| Logo | replace `img/logo.svg` |
| Flags | replace the files in `img/flags/` |
| Reports per page | `PER_PAGE` at the top of `js/reports.js` |
| Adding a page | copy an existing page, change it, add it to the menu and footer links of that site |
