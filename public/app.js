const form = document.getElementById('messageForm');
const messageContainer = document.getElementById('messages');

const socket = io();
const nickname = sessionStorage.getItem('nickname');

if(!nickname) {
   window.location.replace('/');
}

socket.on('connect', () => {
   socket.emit('join', nickname);
})

function displayMessage(message) {
   const empty = messageContainer.querySelector('.empty');
   if (empty) empty.remove();

   const div = document.createElement('div');
   div.className = 'message';

   const isOwnMessage = message.name === nickname;

   if (isOwnMessage) {
      div.classList.add('own-message');
   } else {
      div.classList.add('other-message');

      const avatar = document.createElement('span');
      avatar.className = 'avatar';
      avatar.textContent = (message.name || '?').trim().charAt(0).toUpperCase();

      div.appendChild(avatar);
   }

   const body = document.createElement('div');
   body.className = 'message-body';

   if (!isOwnMessage) {
      const name = document.createElement('strong');
      name.textContent = message.name?.trim();
      body.appendChild(name);
   }

   const text = document.createElement('p');
   text.textContent = message.text?.trim();

   const time = document.createElement('small');
   time.textContent = new Date(message.timeStamp).toLocaleString();

   body.append(text, time);
   div.appendChild(body);

   messageContainer.appendChild(div);
   messageContainer.scrollTop = messageContainer.scrollHeight;
}

function displayNotice(message) {
   const notice = document.createElement('div');

   notice.className = 'system-notice';
   notice.textContent = message.text;

   messageContainer.appendChild(notice);
   messageContainer.scrollTop = messageContainer.scrollHeight;
}

socket.on('user joined', (message) => {
   displayNotice(message);
});

socket.on('newMessage', (message) => {
   console.log('New message received:', message);
   displayMessage(message);
});

socket.on('user left', (message) => {
   displayNotice(message);
});

socket.on('history', (messages) => {
   messageContainer.textContent = '';

   if(messages.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'No messages yet. Be the first to say hi!';

      messageContainer.appendChild(empty);
      return;
   }
   messages.forEach(displayMessage);
});

form.addEventListener('submit', (e) => {
   e.preventDefault();

   const text = document.getElementById('text').value.trim();
   if(!text) return;

   socket.emit('chat message', text);

   document.getElementById('text').value = '';
   document.getElementById('text').focus();
});