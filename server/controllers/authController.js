const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sql, getPool } = require('../db/pool');

const login = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'login.error.invalid' });
  }

  try {
    const pool = await getPool();

    const userResult = await pool.request()
      .input('username', sql.NVarChar(50), username)
      .query('SELECT * FROM RMS_Users WHERE Username = @username');

    if (userResult.recordset.length === 0) {
      return res.status(401).json({ message: 'login.error.invalid' });
    }

    const user = userResult.recordset[0];

    if (!user.IsActive) {
      return res.status(403).json({ message: 'login.error.inactive' });
    }

    const valid = await bcrypt.compare(password, user.PasswordHash);
    if (!valid) {
      return res.status(401).json({ message: 'login.error.invalid' });
    }

    const permsResult = await pool.request()
      .input('role', sql.NVarChar(20), user.Role)
      .query('SELECT Module, CanView, CanUpload, CanApprove FROM RMS_UserPermissions WHERE Role = @role');

    const permissions = {};
    for (const p of permsResult.recordset) {
      permissions[p.Module] = {
        view:    !!p.CanView,
        upload:  !!p.CanUpload,
        approve: !!p.CanApprove,
      };
    }

    const payload = {
      UserID:      user.UserID,
      Username:    user.Username,
      FullName:    user.FullName,
      Role:        user.Role,
      LocationID:  user.LocationID,
      permissions,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });

    res.json({ token, user: payload });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

const me = (req, res) => {
  res.json({ user: req.user });
};

module.exports = { login, me };
