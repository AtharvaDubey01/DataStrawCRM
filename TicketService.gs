/**
 * TicketService.gs — CRUD operations for the "Tickets" Google Sheet.
 * All functions are exposed via handleRequest() in Code.gs.
 * Depends on helpers defined in Utils.gs.
 */

/**
 * createTicket(data) — Appends a new ticket row to the Tickets sheet.
 * Auto-generates TicketID, CreatedAt, and UpdatedAt. Validates required fields.
 *
 * @param {Object} data - Ticket data from the frontend form:
 *   { customerName, email, phone, channel, status, escalationLevel,
 *     assignedTo, orderId, queryTheme, actionTaken, issueDescription,
 *     resolutionNotes, escalationHistory }
 * @returns {Object} The newly created ticket object (includes generated TicketID).
 * @throws {Error} If validation fails or the sheet write fails.
 */
function createTicket(data) {
  try {
    // Validate required fields before touching the sheet
    validateTicketData(data);

    var sheet    = getSheet('Tickets');
    var ticketId = generateTicketID();
    var now      = formatDate(new Date());

    // Build row in the exact column order of the Tickets sheet:
    // TicketID | CreatedAt | UpdatedAt | CustomerName | Email | Phone | Channel |
    // Status | EscalationLevel | AssignedTo | OrderID | QueryTheme | ActionTaken |
    // IssueDescription | ResolutionNotes | EscalationHistory
    var newRow = [
      ticketId,
      now,
      now,
      data.customerName    || '',
      data.email           || '',
      data.phone           || '',
      data.channel         || 'Emails',
      data.status          || 'Pending',
      data.escalationLevel || 'L1',
      data.assignedTo      || '',
      data.orderId         || '',
      data.queryTheme      || '',
      data.actionTaken     || '',
      data.issueDescription|| '',
      data.resolutionNotes || '',
      data.escalationHistory || ''
    ];

    sheet.appendRow(newRow);

    // Return the ticket object as confirmation
    return rowToTicket(newRow);

  } catch (err) {
    Logger.log('createTicket error: ' + err.message);
    throw new Error('createTicket failed: ' + err.message);
  }
}

/**
 * getAllTickets() — Reads every data row from the Tickets sheet and returns
 * an array of ticket objects, sorted newest first (by CreatedAt descending).
 *
 * @returns {Object[]} Array of ticket objects. Empty array if no tickets exist.
 * @throws {Error} If the sheet cannot be read.
 */
function getAllTickets() {
  try {
    var sheet   = getSheet('Tickets');
    var lastRow = sheet.getLastRow();

    // No data rows — return empty array
    if (lastRow <= 1) return [];

    var data    = sheet.getRange(2, 1, lastRow - 1, 16).getValues();
    var tickets = data
      .filter(function(row) { return row[0] !== ''; }) // skip blank rows
      .map(function(row)   { return rowToTicket(row); });

    // Sort newest first using CreatedAt string (ISO format sorts lexicographically)
    tickets.sort(function(a, b) {
      return b.createdAt.localeCompare(a.createdAt);
    });

    return tickets;

  } catch (err) {
    Logger.log('getAllTickets error: ' + err.message);
    throw new Error('getAllTickets failed: ' + err.message);
  }
}

/**
 * getTicketById(ticketId) — Finds and returns a single ticket by its TicketID.
 *
 * @param {string} ticketId - The TicketID to look up (e.g. "TKT-20260516-0001").
 * @returns {Object} The matching ticket object.
 * @throws {Error} If the ticket is not found.
 */
function getTicketById(ticketId) {
  try {
    var sheet   = getSheet('Tickets');
    var lastRow = sheet.getLastRow();

    if (lastRow <= 1) throw new Error('No tickets found.');

    var data = sheet.getRange(2, 1, lastRow - 1, 16).getValues();

    for (var i = 0; i < data.length; i++) {
      if (String(data[i][0]) === String(ticketId)) {
        return rowToTicket(data[i]);
      }
    }

    throw new Error('Ticket not found: ' + ticketId);

  } catch (err) {
    Logger.log('getTicketById error: ' + err.message);
    throw new Error('getTicketById failed: ' + err.message);
  }
}

/**
 * updateTicket(ticketId, data) — Updates an existing ticket row with new field values.
 * Only provided (non-undefined) fields are overwritten. UpdatedAt is always refreshed.
 * Appends a line to EscalationHistory if EscalationLevel changed.
 *
 * @param {string} ticketId - The TicketID of the ticket to update.
 * @param {Object} data     - Object containing fields to update (partial updates allowed).
 * @returns {Object} The updated ticket object.
 * @throws {Error} If the ticket is not found or the write fails.
 */
function updateTicket(ticketId, data) {
  try {
    var sheet   = getSheet('Tickets');
    var lastRow = sheet.getLastRow();

    if (lastRow <= 1) throw new Error('No tickets found.');

    var allData  = sheet.getRange(2, 1, lastRow - 1, 16).getValues();
    var rowIndex = -1;

    for (var i = 0; i < allData.length; i++) {
      if (String(allData[i][0]) === String(ticketId)) {
        rowIndex = i;
        break;
      }
    }

    if (rowIndex === -1) throw new Error('Ticket not found: ' + ticketId);

    var existing = allData[rowIndex];
    var now      = formatDate(new Date());

    // Merge: use incoming data if present, else keep existing value
    function pick(newVal, existingVal) {
      return (newVal !== undefined && newVal !== null) ? newVal : existingVal;
    }

    // Check if escalation level changed — if so, append to history
    var newEscLevel   = pick(data.escalationLevel, existing[8]);
    var existingHistory = String(existing[15] || '');
    var escalationHistory = existingHistory;
    if (newEscLevel !== String(existing[8]) && String(existing[8]) !== '') {
      var historyEntry = now + ' | Changed from ' + existing[8] + ' to ' + newEscLevel;
      escalationHistory = existingHistory
        ? existingHistory + '\n' + historyEntry
        : historyEntry;
    }

    // Build updated row preserving TicketID (col 0) and CreatedAt (col 1)
    var updatedRow = [
      existing[0],                                   // 0  TicketID (immutable)
      existing[1],                                   // 1  CreatedAt (immutable)
      now,                                           // 2  UpdatedAt
      pick(data.customerName,     existing[3]),      // 3  CustomerName
      pick(data.email,            existing[4]),      // 4  Email
      pick(data.phone,            existing[5]),      // 5  Phone
      pick(data.channel,          existing[6]),      // 6  Channel
      pick(data.status,           existing[7]),      // 7  Status
      newEscLevel,                                   // 8  EscalationLevel
      pick(data.assignedTo,       existing[9]),      // 9  AssignedTo
      pick(data.orderId,          existing[10]),     // 10 OrderID
      pick(data.queryTheme,       existing[11]),     // 11 QueryTheme
      pick(data.actionTaken,      existing[12]),     // 12 ActionTaken
      pick(data.issueDescription, existing[13]),     // 13 IssueDescription
      pick(data.resolutionNotes,  existing[14]),     // 14 ResolutionNotes
      escalationHistory                              // 15 EscalationHistory
    ];

    // Sheet row index is rowIndex + 2 (1-based, row 1 = headers)
    sheet.getRange(rowIndex + 2, 1, 1, 16).setValues([updatedRow]);

    return rowToTicket(updatedRow);

  } catch (err) {
    Logger.log('updateTicket error: ' + err.message);
    throw new Error('updateTicket failed: ' + err.message);
  }
}

/**
 * deleteTicket(ticketId) — Permanently removes a ticket row from the Tickets sheet.
 *
 * @param {string} ticketId - The TicketID of the ticket to delete.
 * @returns {Object} Confirmation object { deleted: true, ticketId }.
 * @throws {Error} If the ticket is not found.
 */
function deleteTicket(ticketId) {
  try {
    var sheet   = getSheet('Tickets');
    var lastRow = sheet.getLastRow();

    if (lastRow <= 1) throw new Error('No tickets found.');

    var allData  = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var rowIndex = -1;

    for (var i = 0; i < allData.length; i++) {
      if (String(allData[i][0]) === String(ticketId)) {
        rowIndex = i;
        break;
      }
    }

    if (rowIndex === -1) throw new Error('Ticket not found: ' + ticketId);

    // deleteRow uses 1-based sheet row index; data starts at row 2
    sheet.deleteRow(rowIndex + 2);

    return { deleted: true, ticketId: ticketId };

  } catch (err) {
    Logger.log('deleteTicket error: ' + err.message);
    throw new Error('deleteTicket failed: ' + err.message);
  }
}
