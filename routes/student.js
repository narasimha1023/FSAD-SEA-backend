const router = require('express').Router();
const { read, write } = require('../middleware/db');
const layout = require('../views/layout');
const { requireStudent } = require('../middleware/auth');

router.use(requireStudent);

// Dashboard
router.get('/dashboard', (req, res) => {
  const db = read();
  const myActivities = db.activities.filter(a => a.members.includes(req.session.userId));
  const myEvents = db.events.filter(e => e.registrations.includes(req.session.userId));
  const upcoming = db.events.filter(e => new Date(e.date) >= new Date()).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 3);

  res.send(layout('Student Dashboard', `
    <div class="page-header">
      <h1>🎓 Welcome, ${req.session.name}!</h1>
      <span class="badge badge-club">Student</span>
    </div>
    <div class="stats-grid">
      <div class="stat-card"><div class="num">${myActivities.length}</div><div class="label">Activities Joined</div></div>
      <div class="stat-card green"><div class="num">${myEvents.length}</div><div class="label">Events Registered</div></div>
      <div class="stat-card purple"><div class="num">${db.activities.length}</div><div class="label">Available Activities</div></div>
      <div class="stat-card orange"><div class="num">${db.events.filter(e => new Date(e.date) >= new Date()).length}</div><div class="label">Upcoming Events</div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h2>🏆 My Activities</h2>
        ${myActivities.length ? myActivities.map(a => `
          <div style="padding:.6rem 0;border-bottom:1px solid #e2e8f0">
            <strong>${a.name}</strong> <span class="badge badge-${a.category.toLowerCase()}">${a.category}</span>
            <div style="font-size:.8rem;color:#718096;margin-top:.2rem">🕐 ${a.schedule} | 📍 ${a.venue}</div>
          </div>`).join('') : '<p class="empty">You haven\'t joined any activities yet.</p>'}
        <div style="margin-top:1rem"><a href="/student/activities" class="btn btn-primary btn-sm">Browse Activities →</a></div>
      </div>
      <div class="card">
        <h2>📅 Upcoming Events</h2>
        ${upcoming.length ? upcoming.map(e => {
          const registered = e.registrations.includes(req.session.userId);
          return `<div style="padding:.6rem 0;border-bottom:1px solid #e2e8f0">
            <strong>${e.title}</strong> ${registered ? '<span class="badge badge-upcoming">Registered</span>' : ''}
            <div style="font-size:.8rem;color:#718096;margin-top:.2rem">📅 ${e.date} | 📍 ${e.venue}</div>
          </div>`;
        }).join('') : '<p class="empty">No upcoming events.</p>'}
        <div style="margin-top:1rem"><a href="/student/events" class="btn btn-primary btn-sm">Browse Events →</a></div>
      </div>
    </div>
  `, req.session));
});

// Browse Activities
router.get('/activities', (req, res) => {
  const db = read();
  const filter = req.query.category || 'All';
  const activities = filter === 'All' ? db.activities : db.activities.filter(a => a.category === filter);

  res.send(layout('Activities', `
    <div class="page-header"><h1>🏆 Extracurricular Activities</h1></div>
    <div class="card" style="padding:1rem">
      <div style="display:flex;gap:.5rem;flex-wrap:wrap">
        ${['All','Club','Sports','Cultural','Academic'].map(c =>
          `<a href="/student/activities?category=${c}" class="btn btn-sm ${filter===c?'btn-primary':'btn-warning'}">${c}</a>`
        ).join('')}
      </div>
    </div>
    ${req.query.msg ? `<div class="alert alert-success">${req.query.msg}</div>` : ''}
    ${req.query.error ? `<div class="alert alert-error">${req.query.error}</div>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:1rem">
      ${activities.map(a => {
        const joined = a.members.includes(req.session.userId);
        const full = a.members.length >= a.maxMembers;
        return `<div class="card" style="margin:0">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:.5rem">
            <h3 style="color:#2d3748;font-size:1rem">${a.name}</h3>
            <span class="badge badge-${a.category.toLowerCase()}">${a.category}</span>
          </div>
          <p style="color:#718096;font-size:.85rem;margin-bottom:.8rem">${a.description}</p>
          <div style="font-size:.82rem;color:#4a5568;margin-bottom:.8rem">
            🕐 ${a.schedule}<br>📍 ${a.venue}<br>👥 ${a.members.length}/${a.maxMembers} members
          </div>
          ${joined
            ? `<form method="POST" action="/student/activities/leave/${a.id}"><button class="btn btn-danger btn-sm" style="width:100%">Leave Activity</button></form>`
            : full
              ? `<button class="btn btn-sm" style="width:100%;background:#e2e8f0;color:#718096;cursor:not-allowed" disabled>Activity Full</button>`
              : `<form method="POST" action="/student/activities/join/${a.id}"><button class="btn btn-success btn-sm" style="width:100%">Join Activity</button></form>`
          }
        </div>`;
      }).join('') || '<p class="empty">No activities in this category.</p>'}
    </div>
  `, req.session));
});

// Join Activity
router.post('/activities/join/:id', (req, res) => {
  const db = read();
  const a = db.activities.find(x => x.id === req.params.id);
  if (!a) return res.redirect('/student/activities?error=Activity not found');
  if (a.members.includes(req.session.userId)) return res.redirect('/student/activities?error=Already joined');
  if (a.members.length >= a.maxMembers) return res.redirect('/student/activities?error=Activity is full');
  a.members.push(req.session.userId);
  write(db);
  res.redirect('/student/activities?msg=Successfully joined ' + a.name);
});

// Leave Activity
router.post('/activities/leave/:id', (req, res) => {
  const db = read();
  const a = db.activities.find(x => x.id === req.params.id);
  if (a) a.members = a.members.filter(m => m !== req.session.userId);
  write(db);
  res.redirect('/student/activities?msg=Left ' + a.name);
});

// Browse Events
router.get('/events', (req, res) => {
  const db = read();
  const filter = req.query.category || 'All';
  const events = (filter === 'All' ? db.events : db.events.filter(e => e.category === filter))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  res.send(layout('Events', `
    <div class="page-header"><h1>📅 Upcoming Events</h1></div>
    <div class="card" style="padding:1rem">
      <div style="display:flex;gap:.5rem;flex-wrap:wrap">
        ${['All','Sports','Academic','Cultural','Club'].map(c =>
          `<a href="/student/events?category=${c}" class="btn btn-sm ${filter===c?'btn-primary':'btn-warning'}">${c}</a>`
        ).join('')}
      </div>
    </div>
    ${req.query.msg ? `<div class="alert alert-success">${req.query.msg}</div>` : ''}
    ${req.query.error ? `<div class="alert alert-error">${req.query.error}</div>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:1rem">
      ${events.map(e => {
        const registered = e.registrations.includes(req.session.userId);
        const full = e.registrations.length >= e.maxRegistrations;
        const isPast = new Date(e.date) < new Date();
        return `<div class="card" style="margin:0;${isPast?'opacity:.7':''}">
          <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:.5rem">
            <h3 style="color:#2d3748;font-size:1rem">${e.title}</h3>
            <span class="badge badge-${isPast?'past':'upcoming'}">${isPast?'Past':'Upcoming'}</span>
          </div>
          <span class="badge badge-${e.category.toLowerCase()}" style="margin-bottom:.5rem">${e.category}</span>
          <p style="color:#718096;font-size:.85rem;margin-bottom:.8rem">${e.description}</p>
          <div style="font-size:.82rem;color:#4a5568;margin-bottom:.8rem">
            📅 ${e.date} at ${e.time}<br>📍 ${e.venue}<br>👥 ${e.registrations.length}/${e.maxRegistrations} registered
          </div>
          ${isPast ? '<span style="color:#a0aec0;font-size:.85rem">Event has passed</span>'
            : registered
              ? `<form method="POST" action="/student/events/unregister/${e.id}"><button class="btn btn-danger btn-sm" style="width:100%">Cancel Registration</button></form>`
              : full
                ? `<button class="btn btn-sm" style="width:100%;background:#e2e8f0;color:#718096;cursor:not-allowed" disabled>Registration Full</button>`
                : `<form method="POST" action="/student/events/register/${e.id}"><button class="btn btn-success btn-sm" style="width:100%">Register Now</button></form>`
          }
        </div>`;
      }).join('') || '<p class="empty">No events in this category.</p>'}
    </div>
  `, req.session));
});

// Register for Event
router.post('/events/register/:id', (req, res) => {
  const db = read();
  const e = db.events.find(x => x.id === req.params.id);
  if (!e) return res.redirect('/student/events?error=Event not found');
  if (e.registrations.includes(req.session.userId)) return res.redirect('/student/events?error=Already registered');
  if (e.registrations.length >= e.maxRegistrations) return res.redirect('/student/events?error=Registration is full');
  e.registrations.push(req.session.userId);
  write(db);
  res.redirect('/student/events?msg=Successfully registered for ' + e.title);
});

// Unregister from Event
router.post('/events/unregister/:id', (req, res) => {
  const db = read();
  const e = db.events.find(x => x.id === req.params.id);
  if (e) e.registrations = e.registrations.filter(r => r !== req.session.userId);
  write(db);
  res.redirect('/student/events?msg=Registration cancelled for ' + e.title);
});

// My Registrations
router.get('/my-registrations', (req, res) => {
  const db = read();
  const myActivities = db.activities.filter(a => a.members.includes(req.session.userId));
  const myEvents = db.events.filter(e => e.registrations.includes(req.session.userId));

  res.send(layout('My Registrations', `
    <div class="page-header"><h1>📋 My Registrations & Participation</h1></div>
    <div class="card">
      <h2>🏆 Activities I've Joined (${myActivities.length})</h2>
      ${myActivities.length ? `
      <table>
        <thead><tr><th>Activity</th><th>Category</th><th>Schedule</th><th>Venue</th><th>Action</th></tr></thead>
        <tbody>
          ${myActivities.map(a => `<tr>
            <td><strong>${a.name}</strong></td>
            <td><span class="badge badge-${a.category.toLowerCase()}">${a.category}</span></td>
            <td>${a.schedule}</td>
            <td>${a.venue}</td>
            <td><form method="POST" action="/student/activities/leave/${a.id}">
              <button class="btn btn-danger btn-sm">Leave</button>
            </form></td>
          </tr>`).join('')}
        </tbody>
      </table>` : '<p class="empty">You haven\'t joined any activities.</p>'}
    </div>
    <div class="card">
      <h2>📅 Events I've Registered For (${myEvents.length})</h2>
      ${myEvents.length ? `
      <table>
        <thead><tr><th>Event</th><th>Date</th><th>Venue</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${myEvents.map(e => {
            const isPast = new Date(e.date) < new Date();
            return `<tr>
              <td><strong>${e.title}</strong></td>
              <td>${e.date} ${e.time}</td>
              <td>${e.venue}</td>
              <td><span class="badge badge-${isPast?'past':'upcoming'}">${isPast?'Completed':'Upcoming'}</span></td>
              <td>${!isPast ? `<form method="POST" action="/student/events/unregister/${e.id}">
                <button class="btn btn-danger btn-sm">Cancel</button>
              </form>` : '-'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>` : '<p class="empty">You haven\'t registered for any events.</p>'}
    </div>
  `, req.session));
});

module.exports = router;
