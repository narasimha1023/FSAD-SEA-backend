const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { read, write } = require('../middleware/db');
const layout = require('../views/layout');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin);

// Dashboard
router.get('/dashboard', (req, res) => {
  const db = read();
  const students = db.users.filter(u => u.role === 'student');
  const totalParticipations = db.activities.reduce((s, a) => s + a.members.length, 0);
  const totalRegistrations = db.events.reduce((s, e) => s + e.registrations.length, 0);

  const recentEvents = db.events.slice(-3).reverse();
  const recentActivities = db.activities.slice(-3).reverse();

  res.send(layout('Admin Dashboard', `
    <div class="page-header">
      <h1>📊 Admin Dashboard</h1>
      <span class="badge badge-upcoming">Administrator</span>
    </div>
    <div class="stats-grid">
      <div class="stat-card"><div class="num">${students.length}</div><div class="label">Total Students</div></div>
      <div class="stat-card green"><div class="num">${db.activities.length}</div><div class="label">Activities</div></div>
      <div class="stat-card purple"><div class="num">${db.events.length}</div><div class="label">Events</div></div>
      <div class="stat-card orange"><div class="num">${totalRegistrations}</div><div class="label">Event Registrations</div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h2>📅 Recent Events</h2>
        ${recentEvents.length ? recentEvents.map(e => `
          <div style="padding:.6rem 0;border-bottom:1px solid #e2e8f0">
            <strong>${e.title}</strong>
            <div style="font-size:.8rem;color:#718096;margin-top:.2rem">📅 ${e.date} | 👥 ${e.registrations.length}/${e.maxRegistrations}</div>
          </div>`).join('') : '<p class="empty">No events yet</p>'}
        <div style="margin-top:1rem"><a href="/admin/events" class="btn btn-primary btn-sm">Manage Events →</a></div>
      </div>
      <div class="card">
        <h2>🏆 Recent Activities</h2>
        ${recentActivities.length ? recentActivities.map(a => `
          <div style="padding:.6rem 0;border-bottom:1px solid #e2e8f0">
            <strong>${a.name}</strong> <span class="badge badge-${a.category.toLowerCase()}">${a.category}</span>
            <div style="font-size:.8rem;color:#718096;margin-top:.2rem">👥 ${a.members.length}/${a.maxMembers} members</div>
          </div>`).join('') : '<p class="empty">No activities yet</p>'}
        <div style="margin-top:1rem"><a href="/admin/activities" class="btn btn-primary btn-sm">Manage Activities →</a></div>
      </div>
    </div>
  `, req.session));
});

// Activities List
router.get('/activities', (req, res) => {
  const db = read();
  res.send(layout('Manage Activities', `
    <div class="page-header">
      <h1>🏆 Manage Activities</h1>
      <a href="/admin/activities/new" class="btn btn-success">+ Add Activity</a>
    </div>
    <div class="card">
      ${db.activities.length ? `
      <table>
        <thead><tr><th>Name</th><th>Category</th><th>Schedule</th><th>Venue</th><th>Members</th><th>Actions</th></tr></thead>
        <tbody>
          ${db.activities.map(a => `
          <tr>
            <td><strong>${a.name}</strong><br><small style="color:#718096">${a.description.substring(0,50)}...</small></td>
            <td><span class="badge badge-${a.category.toLowerCase()}">${a.category}</span></td>
            <td>${a.schedule}</td>
            <td>${a.venue}</td>
            <td>${a.members.length}/${a.maxMembers}</td>
            <td>
              <a href="/admin/activities/edit/${a.id}" class="btn btn-warning btn-sm">Edit</a>
              <form method="POST" action="/admin/activities/delete/${a.id}" style="display:inline" onsubmit="return confirm('Delete this activity?')">
                <button type="submit" class="btn btn-danger btn-sm">Delete</button>
              </form>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<p class="empty">No activities found. Add one!</p>'}
    </div>
  `, req.session));
});

// New Activity Form
router.get('/activities/new', (req, res) => {
  res.send(layout('Add Activity', `
    <div class="page-header"><h1>➕ Add New Activity</h1><a href="/admin/activities" class="btn btn-warning">← Back</a></div>
    <div class="card" style="max-width:600px">
      ${req.query.error ? `<div class="alert alert-error">${req.query.error}</div>` : ''}
      <form method="POST" action="/admin/activities">
        <div class="form-group"><label>Activity Name</label><input type="text" name="name" required></div>
        <div class="form-group"><label>Category</label>
          <select name="category"><option>Club</option><option>Sports</option><option>Cultural</option><option>Academic</option></select>
        </div>
        <div class="form-group"><label>Description</label><textarea name="description" required></textarea></div>
        <div class="form-group"><label>Schedule</label><input type="text" name="schedule" placeholder="e.g. Every Monday 4:00 PM" required></div>
        <div class="form-group"><label>Venue</label><input type="text" name="venue" required></div>
        <div class="form-group"><label>Max Members</label><input type="number" name="maxMembers" min="1" value="20" required></div>
        <button type="submit" class="btn btn-success">Create Activity</button>
      </form>
    </div>
  `, req.session));
});

// POST Create Activity
router.post('/activities', (req, res) => {
  const { name, category, description, schedule, venue, maxMembers } = req.body;
  const db = read();
  db.activities.push({ id: `act-${uuidv4().slice(0,8)}`, name, category, description, schedule, venue, maxMembers: parseInt(maxMembers), members: [] });
  write(db);
  res.redirect('/admin/activities');
});

// Edit Activity Form
router.get('/activities/edit/:id', (req, res) => {
  const db = read();
  const a = db.activities.find(x => x.id === req.params.id);
  if (!a) return res.redirect('/admin/activities');
  res.send(layout('Edit Activity', `
    <div class="page-header"><h1>✏️ Edit Activity</h1><a href="/admin/activities" class="btn btn-warning">← Back</a></div>
    <div class="card" style="max-width:600px">
      <form method="POST" action="/admin/activities/edit/${a.id}">
        <div class="form-group"><label>Activity Name</label><input type="text" name="name" value="${a.name}" required></div>
        <div class="form-group"><label>Category</label>
          <select name="category">
            ${['Club','Sports','Cultural','Academic'].map(c => `<option ${a.category===c?'selected':''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Description</label><textarea name="description" required>${a.description}</textarea></div>
        <div class="form-group"><label>Schedule</label><input type="text" name="schedule" value="${a.schedule}" required></div>
        <div class="form-group"><label>Venue</label><input type="text" name="venue" value="${a.venue}" required></div>
        <div class="form-group"><label>Max Members</label><input type="number" name="maxMembers" value="${a.maxMembers}" min="1" required></div>
        <button type="submit" class="btn btn-primary">Update Activity</button>
      </form>
    </div>
  `, req.session));
});

// POST Update Activity
router.post('/activities/edit/:id', (req, res) => {
  const { name, category, description, schedule, venue, maxMembers } = req.body;
  const db = read();
  const a = db.activities.find(x => x.id === req.params.id);
  if (a) Object.assign(a, { name, category, description, schedule, venue, maxMembers: parseInt(maxMembers) });
  write(db);
  res.redirect('/admin/activities');
});

// DELETE Activity
router.post('/activities/delete/:id', (req, res) => {
  const db = read();
  db.activities = db.activities.filter(a => a.id !== req.params.id);
  write(db);
  res.redirect('/admin/activities');
});

// Events List
router.get('/events', (req, res) => {
  const db = read();
  res.send(layout('Manage Events', `
    <div class="page-header">
      <h1>📅 Manage Events</h1>
      <a href="/admin/events/new" class="btn btn-success">+ Add Event</a>
    </div>
    <div class="card">
      ${db.events.length ? `
      <table>
        <thead><tr><th>Title</th><th>Date & Time</th><th>Venue</th><th>Category</th><th>Registrations</th><th>Actions</th></tr></thead>
        <tbody>
          ${db.events.map(e => `
          <tr>
            <td><strong>${e.title}</strong><br><small style="color:#718096">${e.description.substring(0,50)}...</small></td>
            <td>${e.date}<br><small>${e.time}</small></td>
            <td>${e.venue}</td>
            <td><span class="badge badge-${e.category.toLowerCase()}">${e.category}</span></td>
            <td>${e.registrations.length}/${e.maxRegistrations}</td>
            <td>
              <a href="/admin/events/edit/${e.id}" class="btn btn-warning btn-sm">Edit</a>
              <form method="POST" action="/admin/events/delete/${e.id}" style="display:inline" onsubmit="return confirm('Delete this event?')">
                <button type="submit" class="btn btn-danger btn-sm">Delete</button>
              </form>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<p class="empty">No events found. Add one!</p>'}
    </div>
  `, req.session));
});

// New Event Form
router.get('/events/new', (req, res) => {
  res.send(layout('Add Event', `
    <div class="page-header"><h1>➕ Add New Event</h1><a href="/admin/events" class="btn btn-warning">← Back</a></div>
    <div class="card" style="max-width:600px">
      <form method="POST" action="/admin/events">
        <div class="form-group"><label>Event Title</label><input type="text" name="title" required></div>
        <div class="form-group"><label>Category</label>
          <select name="category"><option>Sports</option><option>Academic</option><option>Cultural</option><option>Club</option></select>
        </div>
        <div class="form-group"><label>Description</label><textarea name="description" required></textarea></div>
        <div class="form-group"><label>Date</label><input type="date" name="date" required></div>
        <div class="form-group"><label>Time</label><input type="time" name="time" required></div>
        <div class="form-group"><label>Venue</label><input type="text" name="venue" required></div>
        <div class="form-group"><label>Max Registrations</label><input type="number" name="maxRegistrations" min="1" value="50" required></div>
        <button type="submit" class="btn btn-success">Create Event</button>
      </form>
    </div>
  `, req.session));
});

// POST Create Event
router.post('/events', (req, res) => {
  const { title, category, description, date, time, venue, maxRegistrations } = req.body;
  const db = read();
  db.events.push({ id: `evt-${uuidv4().slice(0,8)}`, title, category, description, date, time, venue, maxRegistrations: parseInt(maxRegistrations), registrations: [], status: 'upcoming' });
  write(db);
  res.redirect('/admin/events');
});

// Edit Event Form
router.get('/events/edit/:id', (req, res) => {
  const db = read();
  const e = db.events.find(x => x.id === req.params.id);
  if (!e) return res.redirect('/admin/events');
  res.send(layout('Edit Event', `
    <div class="page-header"><h1>✏️ Edit Event</h1><a href="/admin/events" class="btn btn-warning">← Back</a></div>
    <div class="card" style="max-width:600px">
      <form method="POST" action="/admin/events/edit/${e.id}">
        <div class="form-group"><label>Event Title</label><input type="text" name="title" value="${e.title}" required></div>
        <div class="form-group"><label>Category</label>
          <select name="category">
            ${['Sports','Academic','Cultural','Club'].map(c => `<option ${e.category===c?'selected':''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Description</label><textarea name="description" required>${e.description}</textarea></div>
        <div class="form-group"><label>Date</label><input type="date" name="date" value="${e.date}" required></div>
        <div class="form-group"><label>Time</label><input type="time" name="time" value="${e.time.replace(' AM','').replace(' PM','')}" required></div>
        <div class="form-group"><label>Venue</label><input type="text" name="venue" value="${e.venue}" required></div>
        <div class="form-group"><label>Max Registrations</label><input type="number" name="maxRegistrations" value="${e.maxRegistrations}" min="1" required></div>
        <button type="submit" class="btn btn-primary">Update Event</button>
      </form>
    </div>
  `, req.session));
});

// POST Update Event
router.post('/events/edit/:id', (req, res) => {
  const { title, category, description, date, time, venue, maxRegistrations } = req.body;
  const db = read();
  const e = db.events.find(x => x.id === req.params.id);
  if (e) Object.assign(e, { title, category, description, date, time, venue, maxRegistrations: parseInt(maxRegistrations) });
  write(db);
  res.redirect('/admin/events');
});

// DELETE Event
router.post('/events/delete/:id', (req, res) => {
  const db = read();
  db.events = db.events.filter(e => e.id !== req.params.id);
  write(db);
  res.redirect('/admin/events');
});

// Students List
router.get('/students', (req, res) => {
  const db = read();
  const students = db.users.filter(u => u.role === 'student');
  res.send(layout('Manage Students', `
    <div class="page-header"><h1>👥 Student Participation</h1></div>
    <div class="card">
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>MFA</th><th>Activities Joined</th><th>Events Registered</th></tr></thead>
        <tbody>
          ${students.map(s => {
            const acts = db.activities.filter(a => a.members.includes(s.id));
            const evts = db.events.filter(e => e.registrations.includes(s.id));
            return `<tr>
              <td><strong>${s.name}</strong></td>
              <td>${s.email}</td>
              <td>${s.mfaEnabled ? '✅ Enabled' : '❌ Not set'}</td>
              <td>${acts.map(a => `<span class="tag">${a.name}</span>`).join('') || '<span style="color:#a0aec0">None</span>'}</td>
              <td>${evts.map(e => `<span class="tag">${e.title}</span>`).join('') || '<span style="color:#a0aec0">None</span>'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `, req.session));
});

module.exports = router;
