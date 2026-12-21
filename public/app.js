const form = document.getElementById('messageForm');
const messageContainer = document.getElementById('messages');
const roomList = document.getElementById('roomList');
const customRoomList = document.getElementById('customRoomList');
const showCreateRoomBtn = document.getElementById('showCreateRoomBtn');
const cancelCreateRoomBtn = document.getElementById('cancelCreateRoomBtn');
const createRoomForm = document.getElementById('createRoomForm');
const roomNameInput = document.getElementById('roomNameInput');

const nickname = sessionStorage.getItem('nickname');
if (!nickname) {
   window.location.replace('/');
}

let clientId = sessionStorage.getItem('chatpulseClientId');
if (!clientId) {
   clientId = crypto.randomUUID();
   sessionStorage.setItem('chatpulseClientId', clientId);
}

const socket = io();
let presenceNotifications = new Map();

const CLS = {
   message: 'flex w-fit max-w-[85%] items-start gap-1 animate-pop',
   ownMessage: 'ml-auto flex-row-reverse',
   otherMessage: 'mr-auto',

   avatar: 'grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-teal-700 font-bold text-white',

   bodyOther: 'm-[5px] min-w-0 max-w-[80%] rounded-[0px_12px_12px_12px] bg-white px-3 pb-1.5 pt-1',
   bodyOwn: 'm-[5px] min-w-36 max-w-[80%] rounded-[12px_0px_12px_12px] px-3 pb-1.5 pt-1 bg-teal-700',

   name: 'block text-[0.7rem] font-semibold text-teal-700',
   text: 'm-0 text-sm',
   textOwn: 'text-white',
   textOther: 'text-slate-700',

   time: 'flex justify-end text-[0.66rem] whitespace-nowrap',
   timeOwn: 'text-teal-300',
   timeOther: 'text-muted',

   notice: 'mx-auto my-1.5 w-fit max-w-[90%] rounded-md bg-white/80 px-2 py-1 text-center text-xs text-teal-800',

   empty: 'empty py-5 text-center font-semibold text-teal-700',
};

const customRooms = new Map();

function displayCustomRoom(room) {
   const roomKey = room.name.toLowerCase();

   // Prevent duplicate room buttons
   if (customRooms.has(roomKey)) return;

   customRooms.set(roomKey, room.name);

   const roomContainer = document.createElement('div');
   roomContainer.className = 'mb-1';

   const roomButton = document.createElement('button');
   roomButton.type = 'button';
   roomButton.dataset.room = room.name;
   roomButton.className = 'custom-room-btn w-full rounded-lg px-3 py-2 text-left text-sm text-white hover:bg-sidebar-hover';
   roomButton.textContent = `# ${room.name}`;

   roomContainer.appendChild(roomButton);
   customRoomList.appendChild(roomContainer);
}

customRoomList.addEventListener('click', (e) => {
   const roomButton = e.target.closest('.custom-room-btn');

   if (!roomButton) return; 
   const roomName = roomButton.dataset.room;

   if(roomName === currentRoom) return;

   if (!joinedCustomRooms.has(roomName)) {
      const confirmJoin = confirm(`Do you want to join ${roomName}?`);
      if(!confirmJoin) return;
   }

   socket.emit('join room', {
      name: nickname,
      room: roomName,
      clientId
   });
});


socket.on('room list', (rooms) => {
   rooms.forEach(room => {
      const isDefaultRoom = ['general', 'study', 'random']
         .includes(room.name.toLowerCase());

      if (!isDefaultRoom) {
         displayCustomRoom(room);
      }
   });
});


socket.on('room created', (room) => {
   displayCustomRoom(room);
});

socket.on('room joined', (roomName) => {
   currentRoom = roomName;
   currentRoomName.textContent = `# ${roomName}`;

   if (!['General', 'Study', 'Random'].includes(roomName)) {
      joinedCustomRooms.add(roomName);

      sessionStorage.setItem(
         'joinedCustomRooms',
         JSON.stringify([...joinedCustomRooms])
      );
   }

   document.querySelectorAll('.room-btn, .custom-room-btn').forEach(button => {
      button.classList.remove(
         'bg-teal-300',
         'font-bold',
         'text-teal-800'
      );
   });

   const selectedButton = [...document.querySelectorAll('.room-btn, .custom-room-btn')]
      .find(button => button.dataset.room === roomName);

   selectedButton?.classList.add(
      'bg-teal-300',
      'font-bold',
      'text-teal-800',
      'focus:bg-teal-300'
   );

   customRoomList.querySelectorAll('.join-room-btn').forEach(button => {
      button.remove();
   });

   createRoomForm.classList.add('hidden');
   showCreateRoomBtn.classList.remove('hidden');
   roomNameInput.value = '';
});


showCreateRoomBtn.addEventListener('click', () => {
   createRoomForm.classList.remove('hidden');
   showCreateRoomBtn.classList.add('hidden');
   roomNameInput.focus();
});


cancelCreateRoomBtn.addEventListener('click', () => {
   createRoomForm.classList.add('hidden');
   showCreateRoomBtn.classList.remove('hidden');
   roomNameInput.value = '';
});


createRoomForm.addEventListener('submit', (e) => {
   e.preventDefault();

   const roomName = roomNameInput.value.trim();
   if (!roomName) return;

   socket.emit('create room', roomName);
});


const currentRoomName = document.getElementById('currentRoomName');

let currentRoom = 'General';

const joinedCustomRooms = new Set(
   JSON.parse(sessionStorage.getItem('joinedCustomRooms') || '[]')
);

const defaultRoomButton = roomList.querySelector('[data-room="General"]');

defaultRoomButton.classList.add(
   'bg-teal-300',
   'font-bold',
   'text-teal-800'
);

roomList.addEventListener('click', (e) => {
   const button = e.target.closest('.room-btn');
   if (!button) return;

   const selectedRoom = button.dataset.room;
   if (selectedRoom === currentRoom) return;

   currentRoom = selectedRoom;
   currentRoomName.textContent = `# ${currentRoom}`;

   document.querySelectorAll('.room-btn').forEach((btn) => {
      btn.classList.remove('bg-teal-300', 'font-bold', 'text-teal-800');
   });

   button.classList.add('bg-teal-300', 'font-bold', 'text-teal-800');

   if (socket.connected) {
      socket.emit('join room', {
         name: nickname,
         room: currentRoom,
         clientId: clientId
      });
   }
});

socket.on('connect', () => {
   socket.emit('join room', {
      name: nickname,
      room: currentRoom,
      clientId: clientId
   });
});

function displayMessage(message) {
   const empty = messageContainer.querySelector('.empty');
   if (empty) empty.remove();

   const div = document.createElement('div');
   const isOwnMessage = message.name === nickname;

   div.className = `${CLS.message} ${isOwnMessage ? CLS.ownMessage : CLS.otherMessage}`;

   if (!isOwnMessage) {
      const avatar = document.createElement('span');
      avatar.className = CLS.avatar;
      avatar.textContent = (message.name || '?').trim().charAt(0).toUpperCase();
      div.appendChild(avatar);
   }

   const body = document.createElement('div');
   body.className = `${isOwnMessage ? CLS.bodyOwn : CLS.bodyOther}`;

   if (!isOwnMessage) {
      const name = document.createElement('strong');
      name.className = CLS.name;
      name.textContent = message.name?.trim();
      body.appendChild(name);
   }

   const text = document.createElement('p');
   text.className = `${CLS.text} ${isOwnMessage ? CLS.textOwn : CLS.textOther}`;
   text.textContent = message.text?.trim();

   const time = document.createElement('small');
   time.className = `${CLS.time} ${isOwnMessage ? CLS.timeOwn : CLS.timeOther}`;
   time.textContent = new Date(message.timeStamp).toLocaleString();

   body.append(text, time);
   div.appendChild(body);

   messageContainer.appendChild(div);
   messageContainer.scrollTop = messageContainer.scrollHeight;
}


function displayNotice(message) {
   const notice = document.createElement('div');
   notice.className = `${CLS.notice} presence-notice`;
   notice.textContent = message.text;

   messageContainer.appendChild(notice);
   messageContainer.scrollTop = messageContainer.scrollHeight;
}


function renderPresenceNotifications() {
   messageContainer.querySelectorAll('.presence-notice').forEach((notice) => {
      notice.remove();
   });

   presenceNotifications.forEach((notification) => {
      displayNotice({
         text: `${notification.name} ${notification.event}`
      });
   });
}


function handlePresenceNotification(notification) {
   if (presenceNotifications.has(notification.id)) return;

   presenceNotifications.set(notification.id, notification);

   displayNotice(notification);

   const notices = messageContainer.querySelectorAll('.notice');
   notices[notices.length - 1]?.classList.add('presence-notice');
}


socket.on('user joined', handlePresenceNotification);
socket.on('user left', handlePresenceNotification);

socket.on('newMessage', (message) => {
   console.log('New message received:', message);
   displayMessage(message);
});

socket.on('history', (messages) => {
   messageContainer.textContent = '';

   renderPresenceNotifications();

   if (messages.length === 0) {
      const empty = document.createElement('p');
      empty.className = CLS.empty;
      empty.textContent = 'No messages yet. Be the first to say hi!';
      messageContainer.appendChild(empty);
      return;
   }
   messages.forEach(displayMessage);
});

socket.on('presence history', (notifications) => {
   presenceNotifications = new Map(
      notifications.map(notification => [
         notification.id,
         notification
      ])
   );
});


form.addEventListener('submit', (e) => {
   e.preventDefault();

   const textInput = document.getElementById('text');
   const text = textInput.value.trim();

   if (!text) return;

   socket.emit('chat message', text);

   textInput.value = '';
   textInput.focus();
});