const { sql, getPool } = require('../db/pool');

// Wraps a single query; returns fallback on any error (table missing, etc.)
const safeQuery = async (pool, fn, fallback) => {
  try {
    return await fn(pool);
  } catch {
    return fallback;
  }
};

const adminStats = async (req, res) => {
  try {
    const pool = await getPool();

    const [msisdn, locs] = await Promise.all([
      safeQuery(pool, (p) => p.request().query(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN SubStatus = 'Active'    THEN 1 ELSE 0 END) AS active,
          SUM(CASE WHEN SubStatus = 'Pool'      THEN 1 ELSE 0 END) AS pool,
          SUM(CASE WHEN SubStatus = 'Suspended' THEN 1 ELSE 0 END) AS suspended
        FROM RMS_MSISDN
      `), { recordset: [{ total: 0, active: 0, pool: 0, suspended: 0 }] }),

      safeQuery(pool, (p) => p.request().query(`
        SELECT COUNT(*) AS total FROM RMS_Locations WHERE IsActive = 1
      `), { recordset: [{ total: 0 }] }),
    ]);

    const s = msisdn.recordset[0];
    res.json({
      total:     s.total     || 0,
      active:    s.active    || 0,
      pool:      s.pool      || 0,
      suspended: s.suspended || 0,
      locations: locs.recordset[0].total || 0,
    });
  } catch (err) {
    console.error('adminStats:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

const myStats = async (req, res) => {
  const locationID = req.user.LocationID;
  try {
    const pool = await getPool();

    const [location, sims] = await Promise.all([
      locationID
        ? safeQuery(pool, (p) => p.request()
            .input('lid', sql.Int, locationID)
            .query('SELECT * FROM RMS_Locations WHERE LocationID = @lid'),
          { recordset: [] })
        : { recordset: [] },

      locationID
        ? safeQuery(pool, (p) => p.request()
            .input('lid', sql.Int, locationID)
            .query(`
              SELECT TOP 100
                MSISDN, IMSI, SubStatus, SubType,
                LocationDate, LocationMoveDesc
              FROM RMS_MSISDN
              WHERE LocationID = @lid
              ORDER BY LocationDate DESC
            `),
          { recordset: [] })
        : { recordset: [] },
    ]);

    res.json({
      location: location.recordset[0] || null,
      sims:     sims.recordset,
    });
  } catch (err) {
    console.error('myStats:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

const deptChart = async (req, res) => {
  try {
    const pool = await getPool();
    const r = await safeQuery(pool, (p) => p.request().query(`
      SELECT l.Department, COUNT(*) AS cnt
      FROM RMS_MSISDN m
      JOIN RMS_Locations l ON m.LocationID = l.LocationID
      GROUP BY l.Department
      ORDER BY cnt DESC
    `), { recordset: [] });
    res.json(r.recordset);
  } catch (err) {
    console.error('deptChart:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

const movementChart = async (req, res) => {
  try {
    const pool = await getPool();
    const r = await safeQuery(pool, (p) => p.request().query(`
      SELECT CAST(aDate AS DATE) AS day, COUNT(*) AS moves
      FROM RMS_MovementHis
      WHERE aDate >= DATEADD(day, -30, GETDATE())
      GROUP BY CAST(aDate AS DATE)
      ORDER BY day ASC
    `), { recordset: [] });
    res.json(r.recordset);
  } catch (err) {
    console.error('movementChart:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

const recentMovements = async (req, res) => {
  try {
    const pool = await getPool();
    const r = await safeQuery(pool, (p) => p.request().query(`
      SELECT TOP 20
        mh.MovementHisID, mh.MSISDN, mh.PackID,
        mh.LocationDate, mh.LocationMoveDesc,
        mh.aUser, mh.aDate,
        fl.Location AS FromLocation,
        tl.Location AS ToLocation
      FROM RMS_MovementHis mh
      JOIN RMS_Locations fl ON mh.FromLocationID = fl.LocationID
      JOIN RMS_Locations tl ON mh.ToLocationID   = tl.LocationID
      ORDER BY mh.aDate DESC
    `), { recordset: [] });
    res.json(r.recordset);
  } catch (err) {
    console.error('recentMovements:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { adminStats, myStats, deptChart, movementChart, recentMovements };
