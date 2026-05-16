/**
 * ExportService.gs — CSV export functionality for the Tickets sheet.
 * Exposed via handleRequest() in Code.gs. Depends on Utils.gs helpers.
 */

/**
 * exportCSV() — Reads all ticket rows (including the header row) from the Tickets sheet
 * and serializes them as a RFC-4180 compliant CSV string.
 * Values containing commas, double quotes, or newlines are properly quoted and escaped.
 *
 * @returns {string} A CSV string with headers on the first line followed by data rows.
 *   Returns only the header line if there are no tickets.
 * @throws {Error} If the sheet cannot be read.
 */
function exportCSV() {
  try {
    var sheet = getSheet('Tickets');
    var lastRow = sheet.getLastRow();

    // Always include the header row (row 1)
    var headers = sheet.getRange(1, 1, 1, 16).getValues()[0];
    var rows = [headers];

    if (lastRow > 1) {
      var data = sheet.getRange(2, 1, lastRow - 1, 16).getValues();
      data.forEach(function(row) {
        if (row[0] !== '') rows.push(row); // skip empty rows
      });
    }

    // Serialize each row to CSV, escaping values per RFC 4180
    var csvLines = rows.map(function(row) {
      return row.map(function(cell) {
        var value = String(cell === null || cell === undefined ? '' : cell);
        // Wrap in double quotes if value contains comma, quote, or newline
        if (value.indexOf(',') !== -1 || value.indexOf('"') !== -1 || value.indexOf('\n') !== -1) {
          value = '"' + value.replace(/"/g, '""') + '"';
        }
        return value;
      }).join(',');
    });

    return csvLines.join('\n');

  } catch (err) {
    Logger.log('exportCSV error: ' + err.message);
    throw new Error('exportCSV failed: ' + err.message);
  }
}
