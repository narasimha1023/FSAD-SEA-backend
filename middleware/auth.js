const requireAuth = (req, res, next) => {
  if (!req.session.userId) return res.redirect('/login');
  next();
};

const requireMFA = (req, res, next) => {
  if (!req.session.userId) return res.redirect('/login');
  if (!req.session.mfaVerified) return res.redirect('/mfa/verify');
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.session.userId) return res.redirect('/login');
  if (!req.session.mfaVerified) return res.redirect('/mfa/verify');
  if (req.session.role !== 'admin') return res.redirect('/student/dashboard');
  next();
};

const requireStudent = (req, res, next) => {
  if (!req.session.userId) return res.redirect('/login');
  if (!req.session.mfaVerified) return res.redirect('/mfa/verify');
  if (req.session.role !== 'student') return res.redirect('/admin/dashboard');
  next();
};

module.exports = { requireAuth, requireMFA, requireAdmin, requireStudent };
