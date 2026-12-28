import { socket } from './socket.js';
import { nickname, clientId } from './session.js';
import {
   roomList,
   customRoomList,
   showCreateRoomBtn,
   cancelCreateRoomBtn,
   createRoomForm,
   roomNameInput,
   currentRoomName
} from './dom.js';

const state = { currentRoom: 'General' };

const customRooms = new Map();

function displayCustomRoom(room) {
   const roomKey = room.name.toLowerCase();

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

   if(roomName === state.currentRoom) return;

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


socket.on('room error', (text) => alert(text));

socket.on('room created', (room) => {
   displayCustomRoom(room);
});

socket.on('room joined', (roomName) => {
   state.currentRoom = roomName;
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
      'focus:bg-teal-300',
      'truncate'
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
   if (selectedRoom === state.currentRoom) return;

   state.currentRoom = selectedRoom;
   currentRoomName.textContent = `# ${state.currentRoom}`;

   document.querySelectorAll('.room-btn').forEach((btn) => {
      btn.classList.remove('bg-teal-300', 'font-bold', 'text-teal-800');
   });

   button.classList.add('bg-teal-300', 'font-bold', 'text-teal-800');

   if (socket.connected) {
      socket.emit('join room', {
         name: nickname,
         room: state.currentRoom,
         clientId: clientId
      });
   }
});

socket.on('connect', () => {
   socket.emit('join room', {
      name: nickname,
      room: state.currentRoom,
      clientId: clientId
   });
});