# Message Board

A simple real-time message board built with **Node.js, Express and Socket.IO**. Users choose a nickname, join the chat, and messages appear instantly for everyone. Messages are kept in server memory, so they are cleared when the server restarts.

## Features

- Join with a nickname (kept in `sessionStorage`, so it survives a page refresh)
- Real-time messaging with Socket.IO (no polling)
- New users receive the existing message history
- Join/leave notices for other users
- Server-side validation (empty message or invalid nickname is ignored)
- Responsive, chat-style UI

## Tech Stack

- **Backend:** Node.js, Express 5, Socket.IO, dotenv
- **Frontend:** HTML, Tailwind CSS (CDN), vanilla JavaScript
- **Storage:** In-memory array (not persisted)
- **Dev tool:** nodemon

## Project Architecture

```
├── server.js                  # Entry point: creates the server and connects the parts
├── src/                       # Backend
│   ├── db/
│   │   ├── database.js        # SQLite connection and tables
│   │   ├── messageQueries.js
│   │   ├── presenceQueries.js
│   │   └── roomQueries.js
│   ├── routes/
│   │   └── pages.js           # GET / and GET /chat
│   └── socket/
│       ├── index.js           # Handles new connections, registers features
│       ├── rooms.js           # Join, create and switch rooms
│       ├── messages.js        # Chat messages
│       └── presence.js        # Online users, join/leave notices
├── public/                    # Frontend
│   ├── index.html             # Nickname (join) page
│   ├── chat.html              # Chat page
│   └── js/
│       ├── nickname.js        # Saves the nickname and redirects to /chat
│       └── chat/
│           ├── main.js        # Entry point: imports each feature
│           ├── socket.js      # Socket.IO connection
│           ├── session.js     # Nickname and client ID
│           ├── dom.js         # Page elements
│           ├── styles.js      # Tailwind class names used by JS
│           ├── rooms.js       # Room list, switching, creating
│           ├── messages.js    # Showing and sending messages
│           └── presence.js    # Join/leave notices
├── .env                       # Local config, e.g. PORT (git-ignored)
└── package.json
```

**Adding a feature:** create a file in `src/socket/` and register it in `src/socket/index.js`, then create a file in `public/js/chat/` and import it in `main.js`.

**How it works**

```
Browser (public/js/chat/)  <--Socket.IO-->  Express + Socket.IO (src/socket/)  -->  in-memory messages array
```

1. The user enters a nickname on `/`; it is saved in `sessionStorage` and the user is sent to `/chat`.
2. On connect, the client emits `join`. The server sends back the message `history` and notifies the other users.
3. When a message is sent, the server validates it, adds the name and timestamp, stores it, and broadcasts it to everyone.
4. When a user disconnects, the other users get a "left" notice.

## Pages and Socket Events

Pages: `GET /` (nickname page) and `GET /chat` (chat page).

| Event          | Direction       | Payload                        | Description                              |
|----------------|-----------------|--------------------------------|------------------------------------------|
| `join`         | client → server | nickname                       | Registers the user                       |
| `history`      | server → client | array of `{ name, text, timeStamp }` | Existing messages for the new user |
| `chat message` | client → server | text                           | Sends a message                          |
| `newMessage`   | server → client | `{ name, text, timeStamp }`    | New message, sent to all users           |
| `user joined` / `user left` | server → client | `{ name, text }`  | Notice shown to other users              |

## Setup Guide

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher (includes npm)
- Git

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/krushna1406/simple-chat.git
   cd simple-chat
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```
   ```bash
   npm install -D nodemon # Optional
   ```

3. **Create the environment file (.env)** (optional, the default port is 3000)
   ```bash
   echo "PORT=3000" > .env
   ```

4. **Start the server**
   ```bash
   npm start          # normal mode
   # or
   npm run dev        # auto-restart on code changes (nodemon)
   ```

5. **Open the app** at [http://localhost:3000](http://localhost:3000)

## Scripts

| Command       | Description                              |
|---------------|------------------------------------------|
| `npm start`   | Run the server with Node                 |
| `npm run dev` | Run the server with nodemon (auto-reload) |