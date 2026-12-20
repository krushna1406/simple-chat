const express = require('express');
const http = require('http');
const app = express();
const path = require('path');
const {Server} = require('socket.io');

const server = http.createServer(app);
const io = new Server(server);
app.set('io', io);

const db = require('./database');

const saveMessage = db.prepare(`
   INSERT INTO messages (room, name, text)
   VALUES (?, ?, ?)
`);

const getRoomMessages = db.prepare(`
   SELECT id, room, name, text, created_at AS timeStamp
   FROM messages
   WHERE room = ?
   ORDER BY id DESC
   LIMIT 50
`);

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

const getRooms = db.prepare(`
   SELECT name, created_by
   FROM rooms
   ORDER BY
      CASE
         WHEN name IN ('General', 'Study', 'Random') THEN 0
         ELSE 1
      END,
      id DESC
`);

const findRoom = db.prepare(`
   SELECT name
   FROM rooms
   WHERE name = ?
`);

const createRoom = db.prepare(`
   INSERT INTO rooms (name, created_by)
   VALUES (?, ?)
`);

require('dotenv').config()

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname,'public')));

app.get('/', (req, res) => {
   res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/chat', (req, res) => {
   res.sendFile(path.join(__dirname, 'public', 'chat.html'));
});

const onlineUsers = new Map();
const DISCONNECT_DELAY = 3000;


function switchRoom(socket, room) {
   const previousRoom = socket.data.room;

   if (previousRoom === room) return;

   if (previousRoom) {
      socket.leave(previousRoom);
   }

   socket.data.room = room;
   socket.join(room);
   socket.emit('room joined', room);

   console.log(`${socket.data.name} entered ${room}`);

   try {
      const presenceHistory = getPresenceHistory
         .all(socket.data.clientId, socket.data.clientId)
         .reverse();

      socket.emit('presence history', presenceHistory);
   } catch (err) {
      console.error('Error loading presence history:', err);
   }

   try {
      const roomMessages = getRoomMessages.all(room).reverse();
      socket.emit('history', roomMessages);
   } catch (err) {
      console.error('Error loading room messages:', err);
      socket.emit('message error', 'Unable to load messages.');
   }
}

io.on('connection', (socket) => {
   console.log('User Connected:', socket.id);

   try {
      socket.emit('room list', getRooms.all());
   } catch (err) {
      console.error('Error loading rooms:', err);
   }

   socket.on('join room', (data) => {
      if (!data || typeof data !== 'object') return;

      const { name, room, clientId } = data;

      if (
         typeof name !== 'string' ||
         typeof room !== 'string' ||
         typeof clientId !== 'string'
      ) return;

      if (
         !name ||
         name.length > 30
      ) return;

      const existingUser = onlineUsers.get(clientId);

      if (existingUser) {
         if (existingUser.disconnectTimer) {
            clearTimeout(existingUser.disconnectTimer);
         }

         existingUser.disconnectTimer = null;
         existingUser.socketId = socket.id;
         existingUser.name = name.trim();
      } else {
         onlineUsers.set(clientId, {
            name: name.trim(),
            socketId: socket.id,
            disconnectTimer: null
         });

         try {
            const result = savePresenceEvent.run(clientId, name.trim(),'joined');

            socket.broadcast.emit('user joined', {
               id: result.lastInsertRowid,
               name: name.trim(),
               event: 'joined',
               text: `${name.trim()} joined`
            });
         } catch(err){
            console.error('Error saving join event:', err);
         }
      }

      socket.data.clientId = clientId;
      socket.data.name = name.trim();

      const existingRoom = findRoom.get(room);

      if (!existingRoom) {
         socket.emit('room error', 'This room does not exist.');
         return;
      }
      switchRoom(socket, existingRoom.name);
   });

   socket.on('create room', (roomName) => {
      if (typeof roomName !== 'string') return;

      roomName = roomName.trim();

      if (!roomName || roomName.length > 30) {
         socket.emit('room error', 'Room name must be between 1 and 30 characters.');
         return;
      }

      const defaultRooms = ['General', 'Study', 'Random'];

      if (defaultRooms.some(room => room.toLowerCase() === roomName.toLowerCase())) {
         socket.emit('room error', 'This room already exists.');
         return;
      }

      if (!socket.data.name) {
         socket.emit('room error', 'Please join ChatPulse first.');
         return;
      }

      try {
         if (findRoom.get(roomName)) {
            socket.emit('room error', 'A room with this name already exists.');
            return;
         }

         createRoom.run(roomName, socket.data.name);

         const newRoom = {
            name: roomName,
            created_by: socket.data.name
         };

         io.emit('room created', newRoom);

         switchRoom(socket, roomName);

         console.log(`${socket.data.name} created room: ${roomName}`);

      } catch (err) {
         console.error('Error creating room:', err);
         socket.emit('room error', 'Unable to create room. Please try again.');
      }
   });

   socket.on('chat message', (text) => {
      if (typeof text !== 'string' || !text.trim() || text.length > 500) return;

      const room = socket.data.room;
      const name = socket.data.name;

      if (!room || !name) return;

      try {
         const result = saveMessage.run(room, name, text.trim());
         const newMsg = {
            name,
            text: text.trim(),
            room,
            timeStamp: new Date()
         };
         io.to(room).emit('newMessage', newMsg);
      } catch(err) {
         console.error('Error saving message:', err);
         socket.emit('message error', 'Unable to send message. Please try again.');
      }
      
   });

   socket.on('disconnect', () => {
      const clientId = socket.data.clientId;
      const user = onlineUsers.get(clientId);

      if (!user || user.socketId !== socket.id) return;

      console.log(`${user.name} disconnected. Waiting for reconnection...`);

      user.disconnectTimer = setTimeout(() => {
         const currentUser = onlineUsers.get(clientId);

         if (!currentUser || currentUser.socketId !== socket.id) return;

         onlineUsers.delete(clientId);

         try{
            const result = savePresenceEvent.run(clientId, currentUser.name, 'left');

            io.emit('user left', {
               id: result.lastInsertRowid,
               name: currentUser.name,
               event: 'left',
               text: `${currentUser.name} left`
            });
         } catch(err) {
            console.error('Error saving leave event: ', err);
         }

         console.log(`${currentUser.name} left ChatPulse`);
      }, DISCONNECT_DELAY);
   });
});

server.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}  `)
});