const { sql, getPool } = require('../db/pool');

const tableAbsent = (err) =>
  err.message && err.message.toLowerCase().includes('invalid object name');

// ─── GET /api/locations ────────────────────────────────────────────────────────
const getLocations = async (req, res) => {
  const { search, department, province, isActive } = req.query;
  try {
    const pool = await getPool();
    let q = `SELECT LocationID, Location, Department, Province, Balance, [Limit],
                    SaleCode, IsActive
             FROM RMS_Locations WHERE 1=1`;
    const req2 = pool.request();

    if (search) {
      q += ` AND (Location LIKE '%'+@search+'%' OR Department LIKE '%'+@search+'%')`;
      req2.input('search', sql.NVarChar(100), search);
    }
    if (department) {
      q += ` AND Department = @dept`;
      req2.input('dept', sql.NVarChar(100), department);
    }
    if (province) {
      q += ` AND Province = @province`;
      req2.input('province', sql.NVarChar(100), province);
    }
    if (isActive !== undefined && isActive !== '') {
      q += ` AND IsActive = @isActive`;
      req2.input('isActive', sql.Bit, isActive === '1' || isActive === 'true' ? 1 : 0);
    }
    q += ` ORDER BY Location`;

    const r = await req2.query(q);
    res.json(r.recordset);
  } catch (err) {
    if (tableAbsent(err)) return res.json([]);
    console.error('locations/get:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// ─── GET /api/locations/departments ───────────────────────────────────────────
const getDepartments = async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request()
      .query(`SELECT DISTINCT Department FROM RMS_Locations
              WHERE Department IS NOT NULL ORDER BY Department`);
    res.json(r.recordset.map(x => x.Department));
  } catch (err) {
    if (tableAbsent(err)) return res.json([]);
    res.status(500).json({ message: err.message });
  }
};

// ─── GET /api/locations/provinces ─────────────────────────────────────────────
const getProvinces = async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request()
      .query(`SELECT DISTINCT Province FROM RMS_Locations
              WHERE Province IS NOT NULL ORDER BY Province`);
    res.json(r.recordset.map(x => x.Province));
  } catch (err) {
    if (tableAbsent(err)) return res.json([]);
    res.status(500).json({ message: err.message });
  }
};

// ─── GET /api/locations/:id ────────────────────────────────────────────────────
const getLocation = async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request()
      .input('id', sql.Int, parseInt(req.params.id))
      .query(`SELECT * FROM RMS_Locations WHERE LocationID = @id`);
    if (!r.recordset.length) return res.status(404).json({ message: 'Not found' });
    res.json(r.recordset[0]);
  } catch (err) {
    if (tableAbsent(err)) return res.status(404).json({ message: 'Not found' });
    res.status(500).json({ message: err.message });
  }
};

// ─── PUT /api/locations/:id ────────────────────────────────────────────────────
const updateLocation = async (req, res) => {
  const { Location, Department, Province, Limit, SaleCode, IsActive } = req.body;
  try {
    const pool = await getPool();
    await pool.request()
      .input('id',         sql.Int,           parseInt(req.params.id))
      .input('location',   sql.NVarChar(200),  Location   ?? null)
      .input('department', sql.NVarChar(100),  Department ?? null)
      .input('province',   sql.NVarChar(100),  Province   ?? null)
      .input('limit',      sql.Int,            Limit != null ? parseInt(Limit) : null)
      .input('saleCode',   sql.NVarChar(50),   SaleCode   ?? null)
      .input('isActive',   sql.Bit,            IsActive ? 1 : 0)
      .query(`UPDATE RMS_Locations SET
                Location   = @location,
                Department = @department,
                Province   = @province,
                [Limit]    = @limit,
                SaleCode   = @saleCode,
                IsActive   = @isActive
              WHERE LocationID = @id`);
    res.json({ ok: true });
  } catch (err) {
    console.error('locations/update:', err.message);
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getLocations, getDepartments, getProvinces, getLocation, updateLocation };
