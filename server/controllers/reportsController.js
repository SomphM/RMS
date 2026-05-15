const XLSX = require('xlsx');
const { sql, getPool } = require('../db/pool');

// ─── Helpers ───────────────────────────────────────────────────────────────────
const toXlsx = (res, data, sheetName, filename) => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', `attachment; filename="${filename}_${Date.now()}.xlsx"`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.end(buf);
};

const safeQuery = async (pool, requestFn) => {
  try { return await requestFn(pool); } catch { return []; }
};

// ─── GET /api/reports/sim-by-location[?format=xlsx] ───────────────────────────
const simByLocation = async (req, res) => {
  try {
    const pool = await getPool();

    let rows = await safeQuery(pool, (p) =>
      p.request().query(`
        SELECT l.LocationID, l.Location, l.Department, l.Province,
               l.Balance,
               COUNT(m.MSISDN) AS SimCount,
               l.[Limit],
               CASE
                 WHEN l.[Limit] IS NOT NULL AND l.Balance > l.[Limit] THEN 'Over'
                 ELSE 'OK'
               END AS LimitStatus
        FROM RMS_Locations l
        LEFT JOIN RMS_MSISDN m ON m.LocationID = l.LocationID
        WHERE l.IsActive = 1
        GROUP BY l.LocationID, l.Location, l.Department, l.Province, l.Balance, l.[Limit]
        ORDER BY l.Department, l.Location
      `).then(r => r.recordset)
    );

    // Fallback: RMS_MSISDN absent — return location data with SimCount = Balance
    if (!rows.length) {
      rows = await safeQuery(pool, (p) =>
        p.request().query(`
          SELECT LocationID, Location, Department, Province,
                 Balance, Balance AS SimCount, [Limit],
                 CASE
                   WHEN [Limit] IS NOT NULL AND Balance > [Limit] THEN 'Over'
                   ELSE 'OK'
                 END AS LimitStatus
          FROM RMS_Locations
          WHERE IsActive = 1
          ORDER BY Department, Location
        `).then(r => r.recordset)
      );
    }

    if (req.query.format === 'xlsx') {
      const export_rows = rows.map(r => ({
        Location:    r.Location,
        Department:  r.Department,
        Province:    r.Province,
        Balance:     r.Balance,
        'SIM Count': r.SimCount,
        Limit:       r.Limit ?? '',
        Status:      r.LimitStatus,
      }));
      return toXlsx(res, export_rows, 'SIM by Location', 'sim_by_location');
    }
    res.json(rows);
  } catch (err) {
    console.error('reports/simByLocation:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// ─── GET /api/reports/movement-history?startDate=&endDate=[&format=xlsx] ──────
const movementHistory = async (req, res) => {
  const { startDate, endDate } = req.query;
  if (!startDate || !endDate) {
    return res.status(400).json({ message: 'startDate and endDate are required' });
  }

  const start = new Date(startDate);
  const end   = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  if (isNaN(start) || isNaN(end)) {
    return res.status(400).json({ message: 'Invalid date format' });
  }
  if (end < start) {
    return res.status(400).json({ message: 'endDate must be after startDate' });
  }

  try {
    const pool = await getPool();

    const rows = await safeQuery(pool, (p) =>
      p.request()
        .input('s', sql.DateTime, start)
        .input('e', sql.DateTime, end)
        .query(`
          SELECT TOP 2000
            mh.MSISDN,
            fl.Location AS [From],
            tl.Location AS [To],
            mh.LocationMoveDesc AS Description,
            mh.aUser AS [User],
            mh.aDate AS [Date]
          FROM RMS_MovementHis mh
          JOIN RMS_Locations fl ON mh.FromLocationID = fl.LocationID
          JOIN RMS_Locations tl ON mh.ToLocationID   = tl.LocationID
          WHERE mh.aDate BETWEEN @s AND @e
          ORDER BY mh.aDate DESC
        `).then(r => r.recordset)
    );

    if (req.query.format === 'xlsx') {
      const export_rows = rows.map(r => ({
        MSISDN:      r.MSISDN,
        From:        r.From,
        To:          r.To,
        Description: r.Description,
        User:        r.User,
        Date:        r.Date ? new Date(r.Date).toISOString().slice(0, 19).replace('T', ' ') : '',
      }));
      return toXlsx(res, export_rows, 'Movement History', 'movement_history');
    }
    res.json(rows);
  } catch (err) {
    console.error('reports/movementHistory:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// ─── GET /api/reports/sale-performance[?format=xlsx] ─────────────────────────
const salePerformance = async (req, res) => {
  try {
    const pool = await getPool();

    let rows = await safeQuery(pool, (p) =>
      p.request().query(`
        SELECT
          l.Location AS SaleName,
          l.SaleCode,
          l.Balance AS CurrentHolding,
          COUNT(mh.MovementHisID) AS TotalReceived,
          MAX(mh.aDate) AS LastReceived
        FROM RMS_Locations l
        LEFT JOIN RMS_MovementHis mh ON mh.ToLocationID = l.LocationID
        WHERE l.Department IN ('3. SALES','6. DIST') AND l.IsActive = 1
        GROUP BY l.LocationID, l.Location, l.SaleCode, l.Balance
        ORDER BY l.Balance DESC
      `).then(r => r.recordset)
    );

    // Fallback: RMS_MovementHis absent
    if (!rows.length) {
      rows = await safeQuery(pool, (p) =>
        p.request().query(`
          SELECT Location AS SaleName, SaleCode,
                 Balance AS CurrentHolding, 0 AS TotalReceived, NULL AS LastReceived
          FROM RMS_Locations
          WHERE Department IN ('3. SALES','6. DIST') AND IsActive = 1
          ORDER BY Balance DESC
        `).then(r => r.recordset)
      );
    }

    if (req.query.format === 'xlsx') {
      const export_rows = rows.map(r => ({
        'Sale Name':       r.SaleName,
        'Sale Code':       r.SaleCode,
        'Current Holding': r.CurrentHolding,
        'Total Received':  r.TotalReceived,
        'Last Received':   r.LastReceived ? new Date(r.LastReceived).toISOString().slice(0, 10) : '',
      }));
      return toXlsx(res, export_rows, 'Sale Performance', 'sale_performance');
    }
    res.json(rows);
  } catch (err) {
    console.error('reports/salePerformance:', err.message);
    res.status(500).json({ message: err.message });
  }
};

module.exports = { simByLocation, movementHistory, salePerformance };
