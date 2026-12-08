/* =====================================================================
   DOCUMENTS/LIST.JS  -  the list of published documents.

   TO PUBLISH A DOCUMENT
   1. Copy the file into this folder (the "documents" folder).
   2. Add one line to the list below:

          ["01.01.2026 12:00", "document.pdf"],

      - the date is dd.mm.yyyy, then a space, then the time hh:mm
        (24-hour clock). The time is optional; leaving it out gives 00:00.
      - every line ENDS WITH A COMMA (the last one may leave it off)
      - the file name is exactly the name of the file, including the ending
      - the file type (PDF, DOCX ...) is found from the file name by itself

   The page then sorts the documents by date and time, creates the filters
   (search, time period and file type) and, once there are more than
   10 documents, the page buttons. To remove a document, delete its line
   (and the file).

   Previews: PDF files, pictures (png, jpg, gif, webp, svg) and txt files
   show a real preview. Other types (docx, xlsx, pptx ...) show their file
   type in the frame, because browsers cannot display them. They still open
   and download by selecting the frame.
   ===================================================================== */

var DOCUMENTS_FOLDER = "documents/";     // where the files are, seen from intelligence/documents.html

var DOCUMENTS = [
//   ["24.12.1988 15:24", "example.pdf"]
];
