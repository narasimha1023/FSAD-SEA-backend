const layout = (title, content, session = {}) => {
  const isAdmin = session.role === 'admin';
  const isStudent = session.role === 'student';
  const loggedIn = !!session.userId && session.mfaVerified;

  const adminNav = loggedIn && isAdmin ? `
    <a href="/admin/dashboard">Dashboard</a>
    <a href="/admin/activities">Activities</a>
    <a href="/admin/events">Events</a>
    <a href="/admin/students">Students</a>
    <a href="/logout" class="logout">Logout</a>` : '';

  const studentNav = loggedIn && isStudent ? `
    <a href="/student/dashboard">Dashboard</a>
    <a href="/student/activities">Activities</a>
    <a href="/student/events">Events</a>
    <a href="/student/my-registrations">My Registrations</a>
    <a href="/logout" class="logout">Logout</a>` : '';

  const guestNav = !loggedIn ? `
    <a href="/login">Login</a>` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - SEA Platform</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Segoe UI',sans-serif;background:#f0f4f8;color:#1a202c;min-height:100vh}
    nav{background:linear-gradient(135deg,#1a365d,#2b6cb0);padding:0 2rem;display:flex;align-items:center;justify-content:space-between;height:60px;box-shadow:0 2px 8px rgba(0,0,0,.3)}
    .nav-brand{color:#fff;font-size:1.3rem;font-weight:700;text-decoration:none;letter-spacing:.5px}
    .nav-brand span{color:#63b3ed}
    .nav-links{display:flex;gap:.5rem;align-items:center}
    .nav-links a{color:#bee3f8;text-decoration:none;padding:.4rem .9rem;border-radius:6px;font-size:.9rem;transition:all .2s}
    .nav-links a:hover{background:rgba(255,255,255,.15);color:#fff}
    .nav-links a.logout{background:#e53e3e;color:#fff;margin-left:.5rem}
    .nav-links a.logout:hover{background:#c53030}
    .nav-user{color:#90cdf4;font-size:.85rem}
    main{max-width:1100px;margin:2rem auto;padding:0 1.5rem}
    .card{background:#fff;border-radius:12px;padding:1.5rem;box-shadow:0 2px 12px rgba(0,0,0,.08);margin-bottom:1.5rem}
    .card h2{color:#2b6cb0;margin-bottom:1rem;font-size:1.2rem;border-bottom:2px solid #ebf8ff;padding-bottom:.5rem}
    .btn{display:inline-block;padding:.5rem 1.2rem;border-radius:8px;border:none;cursor:pointer;font-size:.9rem;text-decoration:none;transition:all .2s;font-weight:500}
    .btn-primary{background:#2b6cb0;color:#fff}.btn-primary:hover{background:#2c5282}
    .btn-success{background:#38a169;color:#fff}.btn-success:hover{background:#276749}
    .btn-danger{background:#e53e3e;color:#fff}.btn-danger:hover{background:#c53030}
    .btn-warning{background:#d69e2e;color:#fff}.btn-warning:hover{background:#b7791f}
    .btn-sm{padding:.3rem .8rem;font-size:.8rem}
    .form-group{margin-bottom:1rem}
    .form-group label{display:block;margin-bottom:.3rem;font-weight:500;color:#4a5568;font-size:.9rem}
    .form-group input,.form-group select,.form-group textarea{width:100%;padding:.6rem .9rem;border:1.5px solid #cbd5e0;border-radius:8px;font-size:.9rem;transition:border .2s}
    .form-group input:focus,.form-group select:focus,.form-group textarea:focus{outline:none;border-color:#2b6cb0;box-shadow:0 0 0 3px rgba(43,108,176,.1)}
    .form-group textarea{resize:vertical;min-height:80px}
    .alert{padding:.8rem 1rem;border-radius:8px;margin-bottom:1rem;font-size:.9rem}
    .alert-error{background:#fff5f5;border:1px solid #fc8181;color:#c53030}
    .alert-success{background:#f0fff4;border:1px solid #68d391;color:#276749}
    .alert-info{background:#ebf8ff;border:1px solid #63b3ed;color:#2b6cb0}
    table{width:100%;border-collapse:collapse;font-size:.9rem}
    th{background:#ebf8ff;color:#2b6cb0;padding:.7rem 1rem;text-align:left;font-weight:600}
    td{padding:.7rem 1rem;border-bottom:1px solid #e2e8f0}
    tr:hover td{background:#f7fafc}
    .badge{display:inline-block;padding:.2rem .6rem;border-radius:20px;font-size:.75rem;font-weight:600}
    .badge-club{background:#ebf8ff;color:#2b6cb0}
    .badge-sports{background:#f0fff4;color:#276749}
    .badge-cultural{background:#faf5ff;color:#6b46c1}
    .badge-academic{background:#fffaf0;color:#c05621}
    .badge-upcoming{background:#f0fff4;color:#276749}
    .badge-past{background:#f7fafc;color:#718096}
    .stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem;margin-bottom:1.5rem}
    .stat-card{background:#fff;border-radius:12px;padding:1.2rem;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.07);border-top:4px solid #2b6cb0}
    .stat-card.green{border-top-color:#38a169}.stat-card.purple{border-top-color:#6b46c1}.stat-card.orange{border-top-color:#d69e2e}
    .stat-card .num{font-size:2rem;font-weight:700;color:#2d3748}
    .stat-card .label{font-size:.8rem;color:#718096;margin-top:.2rem}
    .grid-2{display:grid;grid-template-columns:1fr 1fr;gap:1.5rem}
    @media(max-width:700px){.grid-2{grid-template-columns:1fr}.stats-grid{grid-template-columns:1fr 1fr}}
    .page-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem}
    .page-header h1{font-size:1.5rem;color:#2d3748}
    .empty{text-align:center;padding:2rem;color:#a0aec0;font-size:.95rem}
    .tag{display:inline-block;background:#ebf8ff;color:#2b6cb0;padding:.15rem .5rem;border-radius:4px;font-size:.78rem;margin:.1rem}
  </style>
</head>
<body>
<nav>
  <a href="/" class="nav-brand">SEA <span>Platform</span></a>
  <div class="nav-links">
    ${adminNav}${studentNav}${guestNav}
    ${loggedIn ? `<span class="nav-user">👤 ${session.name}</span>` : ''}
  </div>
</nav>
<main>${content}</main>
</body>
</html>`;
};

module.exports = layout;
