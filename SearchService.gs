/**
 * SearchService.gs — Full-text search and multi-field filter functions for tickets.
 * Exposed via handleRequest() in Code.gs.
 * Depends on helpers in Utils.gs and getAllTickets() in TicketService.gs.
 */

/**
 * searchTickets(query) — Case-insensitive keyword search across key ticket fields.
 * Searched fields: TicketID, CustomerName, Email, Phone, OrderID.
 * Returns all tickets if query is blank.
 *
 * @param {string} query - The search string entered by the user.
 * @returns {Object[]} Array of matching ticket objects (newest first).
 */
function searchTickets(query) {
  try {
    var tickets = getAllTickets();
    if (!query || String(query).trim() === '') return tickets;
    var q = String(query).trim().toLowerCase();
    return tickets.filter(function(ticket) {
      return (
        ticket.ticketId.toLowerCase().includes(q)     ||
        ticket.customerName.toLowerCase().includes(q) ||
        ticket.email.toLowerCase().includes(q)        ||
        ticket.phone.toLowerCase().includes(q)        ||
        ticket.orderId.toLowerCase().includes(q)
      );
    });
  } catch (err) {
    Logger.log('searchTickets error: ' + err.message);
    throw new Error('searchTickets failed: ' + err.message);
  }
}

/**
 * filterTickets(params) — Applies optional filters to the full ticket list.
 * All provided (non-empty) params are combined with AND logic.
 *
 * @param {Object} params - Optional filter fields:
 *   { status, channel, escalationLevel, startDate, endDate, assignedTo }
 * @returns {Object[]} Filtered array of ticket objects (newest first).
 */
function filterTickets(params) {
  try {
    var tickets = getAllTickets();
    var p = params || {};
    return tickets.filter(function(ticket) {
      if (p.status && p.status.trim() !== '' && ticket.status !== p.status.trim()) return false;
      if (p.channel && p.channel.trim() !== '' && ticket.channel !== p.channel.trim()) return false;
      if (p.escalationLevel && p.escalationLevel.trim() !== '' && ticket.escalationLevel !== p.escalationLevel.trim()) return false;
      if (p.startDate && p.startDate.trim() !== '' && ticket.createdAt.substring(0,10) < p.startDate.trim()) return false;
      if (p.endDate && p.endDate.trim() !== '' && ticket.createdAt.substring(0,10) > p.endDate.trim()) return false;
      if (p.assignedTo && p.assignedTo.trim() !== '' && !ticket.assignedTo.toLowerCase().includes(p.assignedTo.trim().toLowerCase())) return false;
      return true;
    });
  } catch (err) {
    Logger.log('filterTickets error: ' + err.message);
    throw new Error('filterTickets failed: ' + err.message);
  }
}
