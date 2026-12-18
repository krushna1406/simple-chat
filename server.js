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

io.on('connection', (socket) => {
   console.log('User Connected: ', socket.id);

   socket.on('join room', ({ name, room }) => {
      if (typeof name !== 'string' || typeof room !== 'string') return;

      name = name.trim();

      if (!name || name.length > 30 || !allowedRooms.includes(room)) return;

      if (socket.data.room) {
         socket.leave(socket.data.room);
      }
      socket.data.name = name;
      socket.data.room = room;
      socket.join(room);

      console.log(`${name} joined ${room}`);

      const roomMessages = messages.filter(msg => msg.room === room);
      socket.emit('history', roomMessages);

      socket.to(room).emit('user joined', {
         name,
         text: `${name} joined`
      });
   });

   socket.on('chat message', (text) => {
      if (typeof text !== 'string' || !text.trim()) return;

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
      const name = socket.data.name;
      const room = socket.data.room;

      console.log(`${name} disconnected:`, socket.id);

      if (name && room) {
         socket.to(room).emit('user left', {
            name,
            text: `${name} left`
         });
      }
   });
});

server.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}  `)
});