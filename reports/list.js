/* =====================================================================
   REPORTS/LIST.JS  -  the list of published reports.

   TO PUBLISH A REPORT
   1. Copy the file into this folder (the "reports" folder).
   2. Add one line to the list below:

          ["25.11.2026 14:30", "report.pdf", "03"],

      - the date is dd.mm.yyyy, then a space, then the time hh:mm
        (24-hour clock). The time is optional; leaving it out gives 00:00.
      - the level is optional and goes LAST, in quotes:
            "01" = Routine       (green frame)
            "02" = Noteworthy    (yellow frame)
            "03" = Significant   (orange frame)
            "04" = Critical      (red frame)
        A report without a level has a plain frame.
      - every line ENDS WITH A COMMA (the last one may leave it off)
      - the file name is exactly the name of the file, including the ending
      - the file type (PDF, DOCX ...) is found from the file name by itself

   The page then sorts the reports by date and time, creates the filters
   (search, time period, file type and level) and, once there are more than
   10 reports, the page buttons. To remove a report, delete its line (and
the file).

   Previews: PDF files, pictures (png, jpg, gif, webp, svg) and txt files show
   a real preview. Other types (docx, xlsx, pptx ...) show their file type in
   the frame, because browsers cannot display them. They still open and
   download by selecting the frame.
   ===================================================================== */

var REPORTS = [
//  ["25.11.1943 09:00", "example.pdf", "01"],
];
