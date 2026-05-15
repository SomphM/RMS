const bcrypt   = require('bcryptjs');
const { sql, getPool } = require('../db/pool');

// ─── GET /api/admin/users ──────────────────────────────────────────────────────
const getUsers = async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT u.UserID, u.FullName, u.Username, u.Role, u.IsActive,
             u.LocationID, l.Location
      FROM RMS_Users u
      LEFT JOIN RMS_Locations l ON u.LocationID = l.LocationID
      ORDER BY u.FullName
    `);
    res.json(r.recordset);
  } catch (err) {
    // Fallback when RMS_Locations absent
    try {
      const pool = await getPool();
      const r = await pool.request().query(`
        SELECT UserID, FullName, Username, Role, IsActive, LocationID, NULL AS Location
        FROM RMS_Users ORDER BY FullName
      `);
      res.json(r.recordset);
    } catch (err2) {
      res.status(500).json({ message: err2.message });
    }
  }
};

// ─── POST /api/admin/users ─────────────────────────────────────────────────────
const createUser = async (req, res) => {
  const { FullName, Username, Password, Role, LocationID, IsActive } = req.body;
  if (!FullName || !Username || !Password || !Role) {
    return res.status(400).json({ message: 'FullName, Username, Password and Role are required' });
  }
  try {
    const pool = await getPool();

    const exists = await pool.request()
      .input('u', sql.NVarChar(50), Username)
      .query('SELECT 1 FROM RMS_Users WHERE Username = @u');
    if (exists.recordset.length) return res.status(409).json({ message: 'Username already exists' });

    const hash = await bcrypt.hash(Password, 12);
    const r = await pool.request()
      .input('fn',  sql.NVarChar(100), FullName)
      .input('u',   sql.NVarChar(50),  Username)
      .input('pw',  sql.NVarChar(255), hash)
      .input('role',sql.NVarChar(20),  Role)
      .input('loc', sql.Int,           LocationID ? parseInt(LocationID) : null)
      .input('act', sql.Bit,           IsActive ? 1 : 1)
      .query(`INSERT INTO RMS_Users (FullName,Username,PasswordHash,Role,LocationID,IsActive)
              OUTPUT INSERTED.UserID
              VALUES (@fn,@u,@pw,@role,@loc,@act)`);
    res.status(201).json({ UserID: r.recordset[0].UserID });
  } catch (err) {
    console.error('admin/createUser:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// ─── PUT /api/admin/users/:id ──────────────────────────────────────────────────
const updateUser = async (req, res) => {
  const { FullName, Role, LocationID, IsActive } = req.body;
  try {
    const pool = await getPool();
    await pool.request()
      .input('id',  sql.Int,           parseInt(req.params.id))
      .input('fn',  sql.NVarChar(100), FullName   ?? null)
      .input('role',sql.NVarChar(20),  Role       ?? null)
      .input('loc', sql.Int,           LocationID ? parseInt(LocationID) : null)
      .input('act', sql.Bit,           IsActive ? 1 : 0)
      .query(`UPDATE RMS_Users SET
                FullName   = @fn,
                Role       = @role,
                LocationID = @loc,
                IsActive   = @act
              WHERE UserID = @id`);
    res.json({ ok: true });
  } catch (err) {
    console.error('admin/updateUser:', err.message);
    res.status(500).json({ message: err.message });
  }
};

// ─── POST /api/admin/users/:id/reset-password ─────────────────────────────────
const resetPassword = async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  try {
    const pool = await getPool();
    const hash = await bcrypt.hash(newPassword, 12);
    await pool.request()
      .input('id', sql.Int,           parseInt(req.params.id))
      .input('pw', sql.NVarChar(255), hash)
      .query('UPDATE RMS_Users SET PasswordHash = @pw WHERE UserID = @id');
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── GET /api/admin/permissions ───────────────────────────────────────────────
const getPermissions = async (req, res) => {
  try {
    const pool = await getPool();
    const r = await pool.request()
      .query('SELECT Role, Module, CanView, CanUpload, CanApprove FROM RMS_UserPermissions ORDER BY Role, Module');
    res.json(r.recordset);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── PUT /api/admin/permissions ───────────────────────────────────────────────
// Body: [{ Role, Module, CanView, CanUpload, CanApprove }, ...]
const updatePermissions = async (req, res) => {
  const rows = req.body;
  if (!Array.isArray(rows) || !rows.length) {
    return res.status(400).json({ message: 'Expected array of permission rows' });
  }
  try {
    const pool = await getPool();
    for (const row of rows) {
      await pool.request()
        .input('role',    sql.NVarChar(20), row.Role)
        .input('module',  sql.NVarChar(50), row.Module)
        .input('view',    sql.Bit,          row.CanView    ? 1 : 0)
        .input('upload',  sql.Bit,          row.CanUpload  ? 1 : 0)
        .input('approve', sql.Bit,          row.CanApprove ? 1 : 0)
        .query(`MERGE RMS_UserPermissions AS t
                USING (SELECT @role AS Role, @module AS Module) AS s
                  ON t.Role = s.Role AND t.Module = s.Module
                WHEN MATCHED THEN
                  UPDATE SET CanView=@view, CanUpload=@upload, CanApprove=@approve
                WHEN NOT MATCHED THEN
                  INSERT (Role,Module,CanView,CanUpload,CanApprove)
                  VALUES (@role,@module,@view,@upload,@approve);`);
    }
    res.json({ ok: true, updated: rows.length });
  } catch (err) {
    console.error('admin/permissions:', err.message);
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getUsers, createUser, updateUser, resetPassword, getPermissions, updatePermissions };
