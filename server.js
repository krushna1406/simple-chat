const express = require('express');
const http = require('http');
const app = express();
const path = require('path');
const {Server} = require('socket.io');

const server = http.createServer(app);
const io = new Server(server);
app.set('io', io);

require('dotenv').config()

const pageRoutes = require('./src/routes/pages');
const setupSocket = require('./src/socket');

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname,'public')));
app.use(pageRoutes);

setupSocket(io);

server.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}  `)
});