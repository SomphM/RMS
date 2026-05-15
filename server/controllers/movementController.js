const XLSX = require('xlsx');
const { sql, getPool } = require('../db/pool');

// ─── Schema bootstrap ──────────────────────────────────────────────────────────
// Ensures RMS_UploadBatch_Items exists; called once per process.
let _schemaReady = false;
const ensureSchema = async (pool) => {
  if (_schemaReady) return;
  await pool.request().query(`
    IF OBJECT_ID('dbo.RMS_UploadBatch_Items','U') IS NULL
    BEGIN
      CREATE TABLE [dbo].[RMS_UploadBatch_Items] (
        [ItemID]     INT           IDENTITY(1,1) PRIMARY KEY,
        [BatchID]    INT           NOT NULL
                       REFERENCES [dbo].[RMS_UploadBatch]([BatchID]) ON DELETE CASCADE,
        [MSISDN]     NVARCHAR(20)  NOT NULL,
        [IMSI]       NVARCHAR(20)  NULL,
        [IssuedTo]   NVARCHAR(100) NULL,
        [LocationID] INT           NULL,
        [Status]     NVARCHAR(20)  NOT NULL DEFAULT 'pending',
        [ErrorMsg]   NVARCHAR(500) NULL
      )
    END
  `);
  _schemaReady = true;
};

// ─── XLSX parser ───────────────────────────────────────────────────────────────
// Column indices (0-based): A=0 … J=9
const C = { NO:0, MSISDN:1, IMSI:2, ICCID:3, BOX:4, TYPE_SIM:5, ISSUE_DATE:6, ISSUED_TO:7, QTY:8, SRF_NO:9 };

const str = (v) => String(v ?? '').trim();

// Expected keywords in header row (row index 3), one per required column index
const REQUIRED_HEADERS = {
  1: 'msisd',        // MSISDN column
  2: 'imsi',         // IMSI column
  3: 'iccid',        // ICCID column
  5: 'type sim',     // Type Sim column
  7: 'issued to',    // Issued To Name column
  9: 'srf',          // SRF No column
};

const parseXlsx = (buffer) => {
  const wb = XLSX.read(buffer, { type:'buffer', cellDates:true });

  if (wb.SheetNames.length !== 1) {
    throw Object.assign(new Error(`File must contain exactly 1 sheet (found ${wb.SheetNames.length})`), { status: 400 });
  }

  const ws   = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header:1, defval:'' });

  const headerRow = rows[3] ?? [];
  const missing = Object.entries(REQUIRED_HEADERS)
    .filter(([col, keyword]) => !str(headerRow[col]).toLowerCase().includes(keyword))
    .map(([, keyword]) => keyword);
  if (missing.length) {
    throw Object.assign(
      new Error(`File format does not match SRF template. Missing or misplaced columns: ${missing.join(', ')}`),
      { status: 400 }
    );
  }

  // Rows 0-2: metadata   Row 3: headers   Row 4+: data
  const metaRows  = rows.slice(0, 3);
  const dataRows  = rows.slice(4).filter(r => str(r[C.MSISDN]));
  const firstData = dataRows[0] ?? [];

  // Pick first non-empty value across meta rows, falling back to first data row
  const cell = (col) => {
    for (const r of metaRows) { const v = str(r[col]); if (v) return v; }
    return str(firstData[col]);
  };

  let issueDate = null;
  for (const r of [...metaRows, firstData]) {
    const v = r[C.ISSUE_DATE];
    if (v instanceof Date)       { issueDate = v; break; }
    if (v) { const d = new Date(v); if (!isNaN(d)) { issueDate = d; break; } }
  }

  return {
    metadata: {
      SRF_No:    cell(C.SRF_NO),
      TypeSim:   cell(C.TYPE_SIM),
      Requester: cell(C.ISSUED_TO),
      TotalQty:  parseInt(cell(C.QTY)) || dataRows.length,
      IssueDate: issueDate,
    },
    items: dataRows.map(r => ({
      MSISDN:   str(r[C.MSISDN]),
      IMSI:     str(r[C.IMSI]),
      ICCID:    str(r[C.ICCID]),
      BoxNo:    str(r[C.BOX]),
      TypeSim:  str(r[C.TYPE_SIM]),
      IssuedTo: str(r[C.ISSUED_TO]),
      SRF_No:   str(r[C.SRF_NO]) || cell(C.SRF_NO),
    })),
  };
};

// ─── POST /upload ──────────────────────────────────────────────────────────────
const upload = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  try {
    const pool = await getPool();
    await ensureSchema(pool);

    const { metadata, items } = parseXlsx(req.file.buffer);
    if (!items.length) return res.status(400).json({ message: 'No data rows found' });

    // ── Resolve "Issued To Name" → LocationID ──────────────────────────────
    const uniqueNames  = [...new Set(items.map(i => i.IssuedTo).filter(Boolean))];
    const locationMap  = {};
    const unmatchedNames = [];

    for (const name of uniqueNames) {
      try {
        const r = await pool.request()
          .input('n', sql.NVarChar(100), name)
          .query(`SELECT TOP 1 LocationID, Location
                  FROM RMS_Locations
                  WHERE Location LIKE '%' + @n + '%' AND IsActive = 1`);
        locationMap[name] = r.recordset[0] ?? null;
        if (!r.recordset[0]) unmatchedNames.push(name);
      } catch {
        locationMap[name] = null;
        if (!unmatchedNames.includes(name)) unmatchedNames.push(name);
      }
    }

    // ── Validate each MSISDN ───────────────────────────────────────────────
    const errors = [];
    const validated = [];

    for (const item of items) {
      const errs = [];

      if (!/^\d{9,15}$/.test(item.MSISDN)) errs.push('Invalid MSISDN format');

      let curLocID = null;
      try {
        const r = await pool.request()
          .input('m', sql.NVarChar(20), item.MSISDN)
          .query('SELECT LocationID FROM RMS_MSISDN WHERE MSISDN = @m');
        if (!r.recordset.length) errs.push('Not found in RMS_MSISDN');
        else curLocID = r.recordset[0].LocationID;
      } catch { /* table absent in dev — skip */ }

      const target = locationMap[item.IssuedTo] ?? null;
      if (curLocID && target && curLocID === target.LocationID) errs.push('Already at target location');

      if (errs.length) errors.push({ MSISDN: item.MSISDN, errors: errs });
      validated.push({ ...item, LocationID: target?.LocationID ?? null, LocationName: target?.Location ?? null, validationErrors: errs });
    }

    // ── Primary ToLocationID (most frequent target) ────────────────────────
    const toCounts = {};
    for (const i of validated) if (i.LocationID) toCounts[i.LocationID] = (toCounts[i.LocationID] || 0) + 1;
    const toLocID = Object.entries(toCounts).sort((a,b) => b[1]-a[1])[0]?.[0] ?? null;

    // ── Insert RMS_UploadBatch ─────────────────────────────────────────────
    const batchRes = await pool.request()
      .input('srf',      sql.NVarChar(30),  metadata.SRF_No    || null)
      .input('type',     sql.NVarChar(50),  metadata.TypeSim   || null)
      .input('req',      sql.NVarChar(100), metadata.Requester || null)
      .input('qty',      sql.Int,           metadata.TotalQty)
      .input('date',     sql.Date,          metadata.IssueDate || null)
      .input('toLocID',  sql.Int,           toLocID ? parseInt(toLocID) : null)
      .input('file',     sql.NVarChar(255), req.file.originalname)
      .input('uid',      sql.Int,           req.user.UserID)
      .query(`
        INSERT INTO RMS_UploadBatch
          (SRF_No,TypeSim,Requester,TotalQty,IssueDate,ToLocationID,FileName,UploadedBy)
        OUTPUT INSERTED.BatchID
        VALUES (@srf,@type,@req,@qty,@date,@toLocID,@file,@uid)
      `);
    const batchID = batchRes.recordset[0].BatchID;

    // ── Insert line items ─────────────────────────────────────────────────
    for (const item of validated) {
      await pool.request()
        .input('bid',  sql.Int,           batchID)
        .input('m',    sql.NVarChar(20),  item.MSISDN)
        .input('imsi', sql.NVarChar(20),  item.IMSI     || null)
        .input('ito',  sql.NVarChar(100), item.IssuedTo  || null)
        .input('loc',  sql.Int,           item.LocationID || null)
        .input('err',  sql.NVarChar(500), item.validationErrors.length ? item.validationErrors.join('; ') : null)
        .query(`INSERT INTO RMS_UploadBatch_Items (BatchID,MSISDN,IMSI,IssuedTo,LocationID,ErrorMsg)
                VALUES (@bid,@m,@imsi,@ito,@loc,@err)`);
    }

    res.json({ batchID, metadata, preview: validated.slice(0,10), totalCount: items.length, unmatchedNames, errors });

  } catch (err) {
    console.error('movement/upload:', err.message);
    res.status(err.status || 500).json({ message: err.message || 'Server error' });
  }
};

// ─── POST /confirm/:batchID ────────────────────────────────────────────────────
const confirmBatch = async (req, res) => {
  const batchID = parseInt(req.params.batchID);
  try {
    const pool = await getPool();

    const bRes = await pool.request()
      .input('bid', sql.Int, batchID)
      .query('SELECT * FROM RMS_UploadBatch WHERE BatchID = @bid');
    if (!bRes.recordset.length) return res.status(404).json({ message: 'Batch not found' });

    const batch = bRes.recordset[0];
    if (batch.Status !== 'pending') return res.status(400).json({ message: `Batch already ${batch.Status}` });

    // Valid items only (no ErrorMsg, has LocationID)
    const iRes = await pool.request()
      .input('bid', sql.Int, batchID)
      .query(`SELECT * FROM RMS_UploadBatch_Items
              WHERE BatchID=@bid AND ErrorMsg IS NULL AND LocationID IS NOT NULL`);
    const items = iRes.recordset;
    if (!items.length) return res.status(400).json({ message: 'No valid items to move' });

    // Snapshot current locations (parameterized — one query per MSISDN)
    const curLocs = {};
    for (const item of items) {
      try {
        const cr = await pool.request()
          .input('m', sql.NVarChar(20), item.MSISDN)
          .query('SELECT LocationID FROM RMS_MSISDN WHERE MSISDN = @m');
        if (cr.recordset.length) curLocs[item.MSISDN] = cr.recordset[0].LocationID;
      } catch {}
    }

    const moveDesc = [batch.SRF_No, batch.Requester].filter(Boolean).join(' ');
    let moved = 0;

    // Move each MSISDN — trigger trgLocationChanged fires automatically
    for (const item of items) {
      try {
        await pool.request()
          .input('loc',  sql.Int,           item.LocationID)
          .input('desc', sql.NVarChar(255),  moveDesc || null)
          .input('usr',  sql.NVarChar(50),   req.user.Username)
          .input('m',    sql.NVarChar(20),   item.MSISDN)
          .query(`
            UPDATE RMS_MSISDN SET
              LocationID       = @loc,
              LocationDate     = GETDATE(),
              LocationMoveDesc = @desc,
              uUser            = @usr,
              uDate            = GETDATE()
            WHERE MSISDN = @m
          `);
        await pool.request()
          .input('iid', sql.Int, item.ItemID)
          .query(`UPDATE RMS_UploadBatch_Items SET Status='moved' WHERE ItemID=@iid`);
        moved++;
      } catch (err) {
        await pool.request()
          .input('iid', sql.Int,           item.ItemID)
          .input('e',   sql.NVarChar(500),  err.message)
          .query(`UPDATE RMS_UploadBatch_Items SET Status='error', ErrorMsg=@e WHERE ItemID=@iid`);
      }
    }

    // Mark batch confirmed
    await pool.request()
      .input('bid', sql.Int, batchID)
      .query(`UPDATE RMS_UploadBatch SET Status='confirmed' WHERE BatchID=@bid`);

    // Update balances
    const toLocID = batch.ToLocationID;
    const fromCounts = {};
    for (const item of items) {
      const from = curLocs[item.MSISDN];
      if (from && from !== item.LocationID) fromCounts[from] = (fromCounts[from] || 0) + 1;
    }

    if (toLocID) {
      try {
        await pool.request().input('n',sql.Int,moved).input('l',sql.Int,toLocID)
          .query('UPDATE RMS_Locations SET Balance=Balance+@n WHERE LocationID=@l');
      } catch {}
    }
    for (const [fid, cnt] of Object.entries(fromCounts)) {
      try {
        await pool.request().input('n',sql.Int,cnt).input('l',sql.Int,parseInt(fid))
          .query('UPDATE RMS_Locations SET Balance=Balance-@n WHERE LocationID=@l');
      } catch {}
    }

    res.json({ moved, batchID });

  } catch (err) {
    console.error('movement/confirm:', err.message);
    res.status(500).json({ message: err.message || 'Server error' });
  }
};

// ─── POST /cancel/:batchID ─────────────────────────────────────────────────────
const cancelBatch = async (req, res) => {
  const batchID = parseInt(req.params.batchID);
  try {
    const pool = await getPool();
    await pool.request()
      .input('bid', sql.Int, batchID)
      .query(`UPDATE RMS_UploadBatch SET Status='cancelled'
              WHERE BatchID=@bid AND Status='pending'`);
    res.json({ ok: true, batchID });
  } catch (err) {
    console.error('movement/cancel:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── GET /batches ──────────────────────────────────────────────────────────────
const getBatches = async (req, res) => {
  try {
    const pool = await getPool();

    // Full join (requires RMS_Locations + RMS_Users)
    let rows = [];
    try {
      const r = await pool.request().query(`
        SELECT b.*, l.Location AS ToLocation, u.FullName AS UploadedByName
        FROM RMS_UploadBatch b
        LEFT JOIN RMS_Locations l ON b.ToLocationID = l.LocationID
        LEFT JOIN RMS_Users     u ON b.UploadedBy   = u.UserID
        ORDER BY b.UploadedAt DESC
      `);
      rows = r.recordset;
    } catch {
      // Fallback: RMS_Locations absent in dev — join only RMS_Users
      const r = await pool.request().query(`
        SELECT b.*, NULL AS ToLocation, u.FullName AS UploadedByName
        FROM RMS_UploadBatch b
        LEFT JOIN RMS_Users u ON b.UploadedBy = u.UserID
        ORDER BY b.UploadedAt DESC
      `);
      rows = r.recordset;
    }

    res.json(rows);
  } catch (err) {
    console.error('movement/batches:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── GET /history/:msisdn ──────────────────────────────────────────────────────
const getMsisdnHistory = async (req, res) => {
  const { msisdn } = req.params;
  try {
    const pool = await getPool();
    let current = null;
    let history = [];

    try {
      const cr = await pool.request()
        .input('m', sql.NVarChar(20), msisdn)
        .query(`
          SELECT m.MSISDN, m.IMSI, m.SubStatus, m.SubType,
                 m.LocationDate, m.LocationMoveDesc,
                 l.LocationID, l.Location, l.Department, l.Province
          FROM RMS_MSISDN m
          LEFT JOIN RMS_Locations l ON m.LocationID = l.LocationID
          WHERE m.MSISDN = @m
        `);
      current = cr.recordset[0] ?? null;
    } catch {}

    try {
      const hr = await pool.request()
        .input('m', sql.NVarChar(20), msisdn)
        .query(`
          SELECT mh.MovementHisID, mh.MSISDN, mh.PackID,
                 mh.LocationDate, mh.LocationMoveDesc, mh.aUser, mh.aDate,
                 fl.Location AS FromLocation, tl.Location AS ToLocation
          FROM RMS_MovementHis mh
          JOIN RMS_Locations fl ON mh.FromLocationID = fl.LocationID
          JOIN RMS_Locations tl ON mh.ToLocationID   = tl.LocationID
          WHERE mh.MSISDN = @m
          ORDER BY mh.aDate DESC
        `);
      history = hr.recordset;
    } catch {}

    res.json({ current, history });
  } catch (err) {
    console.error('movement/history:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { upload, confirmBatch, cancelBatch, getBatches, getMsisdnHistory };
