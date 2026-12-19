const express = require('express');
const http = require('http');
const app = express();
const path = require('path');
const {Server} = require('socket.io');

const server = http.createServer(app);
const io = new Server(server);
app.set('io', io);

const messages = [];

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

const allowedRooms = ['General', 'Study', 'Random'];
const onlineUsers = new Map();
const DISCONNECT_DELAY = 3000;

io.on('connection', (socket) => {
   console.log('User Connected:', socket.id);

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
         name.length > 30 ||
         !allowedRooms.includes(room)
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

         socket.broadcast.emit('user joined', {
            name: name.trim(),
            text: `${name.trim()} joined`
         });
      }

      socket.data.clientId = clientId;
      socket.data.name = name.trim();

      const previousRoom = socket.data.room;

      if (previousRoom === room) return;

      if (previousRoom) {
         socket.leave(previousRoom);
      }

      socket.data.room = room;
      socket.join(room);

      console.log(`${name} entered ${room}`);

      const roomMessages = messages.filter(msg => msg.room === room);
      socket.emit('history', roomMessages);
   });

   socket.on('chat message', (text) => {
      if (typeof text !== 'string' || !text.trim() || text.length > 500) return;

      const room = socket.data.room;
      const name = socket.data.name;

      if (!room || !name) return;

      const newMsg = {
         name,
         text: text.trim(),
         room,
         timeStamp: new Date()
      };
      messages.push(newMsg);
      io.to(room).emit('newMessage', newMsg);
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

         io.emit('user left', {
            name: currentUser.name,
            text: `${currentUser.name} left`
         });

         console.log(`${currentUser.name} left ChatPulse`);
      }, DISCONNECT_DELAY);
   });
});


server.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}  `)
});