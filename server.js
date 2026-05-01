const express = require('express');
const session = require('express-session');
const cors = require('cors');
const layout = require('./views/layout');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'sea-platform-secret-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 2 }
}));

// Home
app.get('/', (req, res) => {
  if (req.session.userId && req.session.mfaVerified) {
    return res.redirect(req.session.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
  }
  res.send(layout('Welcome', `
    <div style="text-align:center;padding:4rem 1rem">
      <div style="font-size:4rem;margin-bottom:1rem">🎓</div>
      <h1 style="font-size:2rem;color:#2b6cb0;margin-bottom:.5rem">Student Extracurricular Activities</h1>
      <p style="color:#718096;font-size:1.1rem;margin-bottom:2rem">Manage clubs, sports, and events all in one place</p>
      <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;margin-bottom:3rem">
        <a href="/login" class="btn btn-primary" style="padding:.8rem 2rem;font-size:1rem">Login to Platform</a>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1.5rem;max-width:800px;margin:0 auto">
        <div class="card" style="text-align:center">
          <div style="font-size:2rem">🏆</div>
          <h3 style="color:#2b6cb0;margin:.5rem 0">Activities</h3>
          <p style="color:#718096;font-size:.85rem">Join clubs, sports teams and more</p>
        </div>
        <div class="card" style="text-align:center">
          <div style="font-size:2rem">📅</div>
          <h3 style="color:#2b6cb0;margin:.5rem 0">Events</h3>
          <p style="color:#718096;font-size:.85rem">Register for upcoming school events</p>
        </div>
        <div class="card" style="text-align:center">
          <div style="font-size:2rem">🔐</div>
          <h3 style="color:#2b6cb0;margin:.5rem 0">Secure Access</h3>
          <p style="color:#718096;font-size:.85rem">MFA-protected login for all users</p>
        </div>
      </div>
    </div>
  `));
});

// Routes
app.use('/', require('./routes/auth'));
app.use('/admin', require('./routes/admin'));
app.use('/student', require('./routes/student'));

app.listen(5000, () => console.log('SEA Platform running on http://localhost:5000'));
