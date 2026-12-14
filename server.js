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
})

app.get('/chat', (req, res) => {
   res.sendFile(path.join(__dirname, 'public', 'chat.html'));
})

io.on('connection', (socket) => {
   console.log('User Connected: ', socket.id);

   socket.on('join', (name) => {
      if(typeof name !== 'string') return;

      name = name.trim();
      if(!name || name.length > 30) return;

      socket.data.name = name;
      console.log(`${name} joined the chat`);

      socket.emit('history', messages);

      socket.broadcast.emit('user joined', {
         name,
         text: `${name} joined`
      });
   });

   socket.on('chat message', (text) => {
      if(typeof text !== 'string' || !text.trim()) return;

      const newMsg = {
         name: socket.data.name || 'Guest',
         text: text.trim(),
         timeStamp: new Date()
      }

      messages.push(newMsg);
      io.emit('newMessage', newMsg);
   });

   socket.on('disconnect', () => {
      const name = socket.data.name;

      console.log(`${name} Disconnected: `, socket.id);

      if(name) {
         socket.broadcast.emit('user left', {
            name,
            text: `${name} left`
         });
      }
   });
})

server.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}  `)
});