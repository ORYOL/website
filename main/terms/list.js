/* =====================================================================
   TERMS/LIST.JS  -  the list of published terms documents.

   TO PUBLISH A TERMS DOCUMENT
   1. Copy the file into this folder (the "terms" folder).
   2. Add one line to the list below:

          ["01.01.2026-31.12.2026", "terms.pdf", "true"],

      - the FIRST value is the period during which the terms are active:
            "01.01.2026-31.12.2026"   active between two dates (inclusive)
            "01.01.2026-today"        active from a date until today
        The dates are dd.mm.yyyy, joined by a hyphen "-".
      - the SECOND value is the file name, exactly as it is, including
        the ending; the file type (PDF, DOCX ...) is found from it by itself
      - the THIRD value is the current activity state, in quotes:
            "true"   = the terms are active now  (green "ACTIVE" mark)
            "false"  = the terms are not active  (red "NOT ACTIVE" mark)

      - every line ENDS WITH A COMMA (the last one may leave it off)

   The page sorts the documents by the start of the period, newest first.
   Until a date is picked, the terms that are active right now are shown.
   Picking a date shows the terms whose period contains that date; picking
   a day with no terms shows a "no terms" message.

   Previews: PDF files and pictures (png, jpg, gif, webp, svg) show a real
   preview. Other types (docx, xlsx, pptx ...) show their file type in the
   frame, because browsers cannot display them. They still open and
   download by selecting the frame.
   ===================================================================== */

var TERMS_FOLDER = "terms/";             // where the files are, seen from main/certificates.html

var TERMS = [
//  ["01.01.2024-31.12.2024", "example_terms.pdf", "true"],
];
