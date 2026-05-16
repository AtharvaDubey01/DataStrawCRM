/**
 * Code.gs — Entry point for the DatastrawCRM Google Apps Script Web App.
 * Serves the HTML frontend and dispatches all backend API actions.
 */

/**
 * doGet(e) — Called by Google Apps Script when the web app URL is visited.
 * Renders the Index.html template and sets XFrameOptions to ALLOWALL
 * so the app can be embedded in iframes if needed.
 *
 * @param {Object} e - The event object passed by Apps Script (unused here).
 * @returns {HtmlOutput} The evaluated HTML page.
 */
function doGet(e) {
  var template = HtmlService.createTemplateFromFile('Index');
  var html = template.evaluate()
    .setTitle('DatastrawCRM — Customer Support Ticketing')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return html;
}

/**
 * include(filename) — Helper function to include HTML partial files inside
 * an HtmlTemplate. Called from within HTML files using <?!= include('filename') ?>.
 *
 * @param {string} filename - The name of the HTML file to include (without .html).
 * @returns {string} The raw content of the included file.
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * handleRequest(action, payload) — Central dispatcher for all frontend API calls.
 * The frontend calls this function via google.script.run and passes an action string
 * plus an optional payload object. Returns a JSON string.
 *
 * @param {string} action  - The action identifier (e.g. 'createTicket', 'getAllTickets').
 * @param {Object} payload - The data payload for the action (may be null or empty).
 * @returns {string} JSON string: { success: true, data: ... } or { success: false, error: ... }
 */
function handleRequest(action, payload) {
  try {
    var result;

    switch (action) {

      // ── Ticket actions ──────────────────────────────────────────────────────
      case 'createTicket':
        result = createTicket(payload);
        break;

      case 'getAllTickets':
        result = getAllTickets();
        break;

      case 'getTicketById':
        // payload = { ticketId: 'TKT-...' }
        result = getTicketById(payload.ticketId);
        break;

      case 'updateTicket':
        // payload = { ticketId: 'TKT-...', data: { ... } }
        result = updateTicket(payload.ticketId, payload.data);
        break;

      case 'deleteTicket':
        // payload = { ticketId: 'TKT-...' }
        result = deleteTicket(payload.ticketId);
        break;

      // ── Search & Filter actions ─────────────────────────────────────────────
      case 'searchTickets':
        // payload = { query: 'search string' }
        result = searchTickets(payload.query);
        break;

      case 'filterTickets':
        // payload = { status, channel, escalationLevel, startDate, endDate, assignedTo }
        result = filterTickets(payload);
        break;

      // ── Order & Team actions ────────────────────────────────────────────────
      case 'getOrderById':
        // payload = { orderId: '...' }
        result = getOrderById(payload.orderId);
        break;

      case 'getTeamMembers':
        result = getTeamMembers();
        break;

      // ── Export action ───────────────────────────────────────────────────────
      case 'exportCSV':
        result = exportCSV();
        break;

      default:
        return JSON.stringify({ success: false, error: 'Unknown action: ' + action });
    }

    return JSON.stringify({ success: true, data: result });

  } catch (err) {
    // Log the full stack trace to the Apps Script logger for debugging
    Logger.log('handleRequest error [' + action + ']: ' + err.message + '\n' + err.stack);
    return JSON.stringify({ success: false, error: err.message });
  }
}
