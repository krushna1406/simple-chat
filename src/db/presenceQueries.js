const db = require('./database');

const savePresenceEvent = db.prepare(`
   INSERT INTO presence_events (client_id, name, event)
   VALUES (?, ?, ?)
`);

const getPresenceHistory = db.prepare(`
   SELECT id, name, event, created_at
   FROM presence_events
   WHERE id > (
      SELECT MAX(id)
      FROM presence_events
      WHERE client_id = ? AND event = 'joined'
   )
   AND client_id != ?
   ORDER BY id DESC
   LIMIT 50
`);

module.exports = { savePresenceEvent, getPresenceHistory };