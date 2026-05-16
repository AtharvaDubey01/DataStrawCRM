/**
 * OrderService.gs — Read operations for the Orders and Team sheets.
 * Exposed via handleRequest() in Code.gs. Depends on Utils.gs helpers.
 */

/**
 * getOrderById(orderId) — Looks up a single order from the Orders sheet by OrderID.
 *
 * @param {string} orderId - The OrderID to search for.
 * @returns {Object} The matching order object with fields:
 *   { orderId, customerName, email, product, orderDate, amount, orderStatus }
 * @throws {Error} If the order is not found.
 */
function getOrderById(orderId) {
  try {
    var sheet   = getSheet('Orders');
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) throw new Error('No orders found.');

    var data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
    for (var i = 0; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(orderId).trim()) {
        return rowToOrder(data[i]);
      }
    }
    throw new Error('Order not found: ' + orderId);
  } catch (err) {
    Logger.log('getOrderById error: ' + err.message);
    throw new Error('getOrderById failed: ' + err.message);
  }
}

/**
 * getTeamMembers() — Returns all rows from the Team sheet as an array of member objects.
 *
 * @returns {Object[]} Array of team member objects:
 *   [{ memberId, name, department, email }, ...]
 * @throws {Error} If the sheet cannot be read.
 */
function getTeamMembers() {
  try {
    var sheet   = getSheet('Team');
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return [];

    var data = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
    return data
      .filter(function(row) { return row[0] !== ''; })
      .map(function(row)    { return rowToTeamMember(row); });
  } catch (err) {
    Logger.log('getTeamMembers error: ' + err.message);
    throw new Error('getTeamMembers failed: ' + err.message);
  }
}
