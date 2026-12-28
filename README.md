# ChatPulse - Messaging App

A real-time chat app built with **Node.js, Express and Socket.IO**. Users choose a nickname and chat in rooms, with emoji reactions, a live online list and typing indicators. Messages and reactions are stored in a local SQLite database.

## Features

- Join with a nickname (kept in `sessionStorage`, so it survives a page refresh)
- Default rooms (General, Study, Random) and custom rooms
- Real-time messaging with Socket.IO
- Emoji reactions (👍 ❤️ 😂 😮 😢 🙏 🎉) on other users' messages, updated live for everyone in the room
  - The reaction button sits beside the message and appears on hover (always visible on touch screens)
  - One reaction per user per message: a new emoji replaces the old one, and the same emoji removes it
  - Reaction counts show below the message; hover a count to see who reacted

- The last 50 messages of a room, with their reactions, are loaded when you enter it
- "3 online" button in the top-right corner that lists the users in the room
- Typing status in the chat header and an animated dots bubble
- Join/leave notices (a 3-second wait means a quick refresh is not shown as leaving)
- Emoji picker, auto-scroll, and Send disabled for empty input
- Server-side checks on nicknames, room names and messages
- Phone-friendly layout

## Tech Stack

- **Backend:** Node.js, Express 5, Socket.IO, better-sqlite3, dotenv
- **Frontend:** HTML, Tailwind CSS (CDN), vanilla JavaScript
- **Storage:** SQLite (`chatpulse.db`, created automatically)
- **Dev tool:** nodemon

## Project Architecture

```
├── server.js                  # Entry point: creates the server and connects the parts
├── src/                       # Backend
│   ├── db/
│   │   ├── database.js        # SQLite connection and tables
│   │   ├── messageQueries.js
│   │   ├── presenceQueries.js
│   │   ├── reactionQueries.js # Save, remove and read reactions
│   │   └── roomQueries.js
│   ├── routes/
│   │   └── pages.js           # GET / and GET /chat
│   └── socket/
│       ├── index.js           # Handles new connections, registers features
│       ├── rooms.js           # Join, create and switch rooms
│       ├── messages.js        # Chat messages
│       ├── reactions.js       # Emoji reactions
│       ├── presence.js        # Join/leave notices
│       ├── roomUsers.js       # Online users in each room
│       └── typing.js          # Typing indicator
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
│           ├── reactions.js   # Reaction button, emoji bar and counts
│           ├── presence.js    # Join/leave notices
│           ├── onlineUsers.js # Online button and list
│           ├── typing.js      # Typing status and bubble
│           └── mobile.js      # Sidebar menu on phones
├── .env                       # Local config, e.g. PORT (git-ignored)
└── package.json
```

**Adding a feature:** create a file in `src/socket/` and register it in `src/socket/index.js`, then create a file in `public/js/chat/` and import it in `main.js` (or in the file that uses it, as `messages.js` does with `reactions.js`).

**How it works**

```
Browser (public/js/chat/)  <-- Socket.IO -->  Express + Socket.IO (src/socket/)  -->  SQLite
```

1. The user enters a nickname on `/`; it is saved in `sessionStorage` and the user is sent to `/chat`.
2. The client emits `join room`. The server sends back the room's history and updates the online list.
3. A message is checked, saved, and sent to everyone in that room.
4. The server keeps a `Map` of socket ID to `{ name, room }`, updated on join, room switch and disconnect.
5. While a user types, others in the room see an indicator. It stops after 1.5 seconds without a keypress.
6. When a user picks an emoji, the client emits `toggle reaction`. The server saves or removes it in the `message_reactions` table and sends the message's updated reactions to the room.

## Pages and Socket Events

Pages: `GET /` (nickname page) and `GET /chat` (chat page).

### Browser to server

| Event | Payload | What it does |
|---|---|---|
| `join room` | `{ name, room, clientId }` | Join or switch to a room |
| `create room` | room name (string) | Create a room and enter it |
| `chat message` | message text (string, max 500) | Send a message |
| `typing` | none | User started typing |
| `stop typing` | none | User paused, sent or cleared the text |
| `toggle reaction` | `{ messageId, emoji }` | Add, change or remove your reaction |

`disconnect` is built into Socket.IO. The server uses it to remove the user from the online list.

### Server to browser

| Event | Sent to | Payload |
|---|---|---|
| `room list` | new connection | `[{ name, created_by }]` |
| `room created` | everyone | `{ name, created_by }` |
| `room joined` | the sender | room name (string) |
| `room users` | everyone in the room | `[name, name, ...]` |
| `history` | the sender | `[{ id, room, name, text, timeStamp, reactions }]` |
| `presence history` | the sender | `[{ id, name, event, created_at }]` |
| `newMessage` | everyone in the room | `{ id, name, text, room, timeStamp }` |
| `typing` | others in the room | `{ id, name }` |
| `stop typing` | others in the room | `{ id, name }` |
| `reaction updated` | everyone in the room | `{ messageId, reactions }`, where `reactions` is `{ emoji: [name, ...] }` |
| `user joined` | everyone else | `{ id, name, event, text }` |
| `user left` | everyone (after 3 s) | `{ id, name, event, text }` |
| `room error` | the sender | error text (string) |
| `message error` | the sender | error text (string) |

## Setup Guide

### Prerequisites

- [Node.js](https://nodejs.org/) v22 or higher (includes npm)
- Git
- An internet connection (styles and icons load from CDNs)

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/krushna1406/simple-chat.git
   cd simple-chat
   ```

2. **Install dependencies** (includes nodemon)
   ```bash
   npm install
   ```

3. **Create a `.env` file** (optional, the default port is 3000)
   ```
   PORT=3000
   ```

4. **Start the server**
   ```bash
   npm start          # normal mode
   # or
   npm run dev        # auto-restart on code changes (nodemon)
   ```

5. **Open the app** at [http://localhost:3000](http://localhost:3000). To try the live features, open 2-3 new tabs, use a different nickname in each and join the same room.

## Scripts

| Command       | Description                              |
|---------------|------------------------------------------|
| `npm start`   | Run the server with Node                 |
| `npm run dev` | Run the server with nodemon (auto-reload) |