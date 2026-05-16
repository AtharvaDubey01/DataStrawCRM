/**
 * Utils.gs — Shared constants and utility helpers for DatastrawCRM.
 * All service files import from this module.
 */

/** @const {string} SPREADSHEET_ID — The ID of the Google Sheet used as the database. */
var SPREADSHEET_ID = 'YOUR-SPREADSHEET-ID';

/**
 * getSheet(name) — Opens the spreadsheet by ID and returns the named sheet.
 * Using openById ensures this works in deployed web apps where
 * getActiveSpreadsheet() would fail.
 *
 * @param {string} name - The exact tab name of the sheet (case-sensitive).
 * @returns {GoogleAppsScript.Spreadsheet.Sheet} The sheet object.
 * @throws {Error} If the sheet does not exist.
 */
function getSheet(name) {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error('Sheet "' + name + '" not found in spreadsheet ' + SPREADSHEET_ID);
  }
  return sheet;
}

/**
 * generateTicketID() — Creates a unique ticket ID in the format TKT-YYYYMMDD-XXXX.
 * The numeric suffix auto-increments by scanning all existing Ticket IDs.
 *
 * @returns {string} A new unique ticket ID, e.g. "TKT-20260516-0042".
 */
function generateTicketID() {
  var today = new Date();
  var datePart = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyyMMdd');

  var sheet = getSheet('Tickets');
  var lastRow = sheet.getLastRow();

  var maxNum = 0;

  if (lastRow > 1) {
    // Column A (index 0) holds TicketID — read all existing IDs
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    ids.forEach(function(row) {
      var id = row[0] ? String(row[0]) : '';
      // Match IDs like TKT-20260516-0042
      var match = id.match(/^TKT-\d{8}-(\d+)$/);
      if (match) {
        var num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });
  }

  var nextNum = maxNum + 1;
  // Zero-pad to 4 digits
  var numPart = String(nextNum).padStart(4, '0');
  return 'TKT-' + datePart + '-' + numPart;
}

/**
 * validateTicketData(data) — Checks that required ticket fields are present and non-empty.
 * Required fields: customerName, email, phone, issueDescription.
 *
 * @param {Object} data - The ticket data object to validate.
 * @throws {Error} If any required field is missing or blank.
 */
function validateTicketData(data) {
  var required = ['customerName', 'email', 'phone', 'issueDescription'];
  required.forEach(function(field) {
    if (!data[field] || String(data[field]).trim() === '') {
      throw new Error('Missing required field: ' + field);
    }
  });

  // Basic email format check
  var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(data.email)) {
    throw new Error('Invalid email format: ' + data.email);
  }
}

/**
 * formatDate(date) — Formats a Date object as an ISO-like string (YYYY-MM-DD HH:MM:SS)
 * using the script's time zone.
 *
 * @param {Date} date - The date to format. Defaults to now if not provided.
 * @returns {string} Formatted date string, e.g. "2026-05-16 14:30:00".
 */
function formatDate(date) {
  var d = date instanceof Date ? date : new Date();
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
}

/**
 * rowToTicket(row) — Converts a raw sheet row array to a ticket object.
 * Column order matches the Tickets sheet definition exactly.
 *
 * @param {Array} row - A single row of values from the Tickets sheet.
 * @returns {Object} A ticket object with named properties.
 */
function rowToTicket(row) {
  return {
    ticketId:         String(row[0]  || ''),
    createdAt:        String(row[1]  || ''),
    updatedAt:        String(row[2]  || ''),
    customerName:     String(row[3]  || ''),
    email:            String(row[4]  || ''),
    phone:            String(row[5]  || ''),
    channel:          String(row[6]  || ''),
    status:           String(row[7]  || ''),
    escalationLevel:  String(row[8]  || ''),
    assignedTo:       String(row[9]  || ''),
    orderId:          String(row[10] || ''),
    queryTheme:       String(row[11] || ''),
    actionTaken:      String(row[12] || ''),
    issueDescription: String(row[13] || ''),
    resolutionNotes:  String(row[14] || ''),
    escalationHistory:String(row[15] || '')
  };
}

/**
 * rowToOrder(row) — Converts a raw sheet row to an order object.
 * Column order matches the Orders sheet definition exactly.
 *
 * @param {Array} row - A single row of values from the Orders sheet.
 * @returns {Object} An order object with named properties.
 */
function rowToOrder(row) {
  return {
    orderId:     String(row[0] || ''),
    customerName:String(row[1] || ''),
    email:       String(row[2] || ''),
    product:     String(row[3] || ''),
    orderDate:   String(row[4] || ''),
    amount:      String(row[5] || ''),
    orderStatus: String(row[6] || '')
  };
}

/**
 * rowToTeamMember(row) — Converts a raw sheet row to a team member object.
 * Column order matches the Team sheet definition exactly.
 *
 * @param {Array} row - A single row of values from the Team sheet.
 * @returns {Object} A team member object with named properties.
 */
function rowToTeamMember(row) {
  return {
    memberId:   String(row[0] || ''),
    name:       String(row[1] || ''),
    department: String(row[2] || ''),
    email:      String(row[3] || '')
  };
}
