const router = require('express').Router();
const bcrypt = require('bcryptjs');
const speakeasy = require('speakeasy');
const { read, write } = require('../middleware/db');
const layout = require('../views/layout');

// GET /login
router.get('/login', (req, res) => {
  if (req.session.userId && req.session.mfaVerified) {
    return res.redirect(req.session.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
  }
  res.send(layout('Login', `
    <div style="max-width:420px;margin:3rem auto">
      <div class="card">
        <div style="text-align:center;margin-bottom:1.5rem">
          <div style="font-size:2.5rem">🎓</div>
          <h1 style="color:#2b6cb0;font-size:1.4rem;margin-top:.5rem">Student Extracurricular</h1>
          <p style="color:#718096;font-size:.85rem">Activities Platform</p>
        </div>
        ${req.query.error ? `<div class="alert alert-error">${req.query.error}</div>` : ''}
        ${req.query.msg ? `<div class="alert alert-success">${req.query.msg}</div>` : ''}
        <form method="POST" action="/login">
          <div class="form-group">
            <label>Email Address</label>
            <input type="email" name="email" placeholder="Enter your email" required>
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" name="password" placeholder="Enter your password" required>
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;padding:.7rem">Login</button>
        </form>
        <div style="margin-top:1rem;padding:.8rem;background:#f7fafc;border-radius:8px;font-size:.8rem;color:#4a5568;line-height:1.8">
          <strong>Demo Credentials (password: password)</strong><br>
          👤 Admin &nbsp;&nbsp;— admin@sea.com<br>
          🎓 Student 1 — john@sea.com<br>
          🎓 Student 2 — jane@sea.com
        </div>
      </div>
    </div>
  `));
});

// POST /login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const db = read();
  const user = db.users.find(u => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.redirect('/login?error=Invalid email or password');
  }
  if (!user.mfaSecret) {
    user.mfaSecret = speakeasy.generateSecret({ length: 20 }).base32;
    user.mfaEnabled = true;
    write(db);
  }
  req.session.userId = user.id;
  req.session.role = user.role;
  req.session.name = user.name;
  req.session.mfaVerified = false;
  res.redirect('/mfa/verify');
});

// GET /mfa/verify
router.get('/mfa/verify', (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  if (req.session.mfaVerified) return res.redirect(req.session.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');

  const db = read();
  const user = db.users.find(u => u.id === req.session.userId);
  const currentCode = speakeasy.totp({ secret: user.mfaSecret, encoding: 'base32' });

  res.send(layout('MFA Verification', `
    <div style="max-width:400px;margin:3rem auto">
      <div class="card">
        <div style="text-align:center;margin-bottom:1.5rem">
          <div style="font-size:2.5rem">🔐</div>
          <h1 style="color:#2b6cb0;font-size:1.3rem;margin-top:.5rem">Two-Factor Verification</h1>
          <p style="color:#718096;font-size:.85rem">Enter the code shown below</p>
        </div>
        <div style="background:#ebf8ff;border:2px solid #63b3ed;border-radius:12px;padding:1.2rem;text-align:center;margin-bottom:1.5rem">
          <div style="font-size:.8rem;color:#2b6cb0;margin-bottom:.4rem;font-weight:600">YOUR CURRENT CODE</div>
          <div style="font-size:2.5rem;font-weight:700;letter-spacing:.4rem;color:#1a365d;font-family:monospace">${currentCode}</div>
          <div style="font-size:.75rem;color:#718096;margin-top:.4rem">Refreshes every 30 seconds</div>
        </div>
        ${req.query.error ? `<div class="alert alert-error">${req.query.error}</div>` : ''}
        <form method="POST" action="/mfa/verify">
          <div class="form-group">
            <label>Enter the 6-digit code above</label>
            <input type="text" name="token" maxlength="6" placeholder="000000" required autocomplete="off"
              style="text-align:center;font-size:1.5rem;letter-spacing:.3rem;font-family:monospace">
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;padding:.7rem">Verify & Login</button>
        </form>
        <div style="text-align:center;margin-top:1rem">
          <a href="/logout" style="color:#718096;font-size:.85rem">← Back to Login</a>
        </div>
      </div>
    </div>
  `));
});

// POST /mfa/verify
router.post('/mfa/verify', (req, res) => {
  if (!req.session.userId) return res.redirect('/login');
  const { token } = req.body;
  const db = read();
  const user = db.users.find(u => u.id === req.session.userId);
  const valid = speakeasy.totp.verify({ secret: user.mfaSecret, encoding: 'base32', token, window: 1 });
  if (!valid) return res.redirect('/mfa/verify?error=Invalid code. Please try again.');
  req.session.mfaVerified = true;
  res.redirect(req.session.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
});

// GET /logout
router.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login?msg=Logged out successfully'));
});

module.exports = router;
