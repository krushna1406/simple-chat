const express = require('express');
const http = require('http');
const app = express();
const path = require('path');
const {Server} = require('socket.io');

const messageRoutes = require('./routes/messageRoutes');

const server = http.createServer(app);
const io = new Server(server);
app.set('io', io);

require('dotenv').config()

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname,'public')));

app.use('/api', messageRoutes);

io.on('connection', (socket) => {
   console.log('User Connected: ', socket.id);

   socket.on('join', (name) => {
      socket.data.name = name;
      console.log(`${name} joined the chat`)
   })

   socket.on('disconnect', () => {
      console.log(`${socket.data.name} Disconnected: `, socket.id);
   })
})

server.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}  `)
});