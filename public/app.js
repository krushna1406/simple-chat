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

   const avatar = document.createElement('span');
   avatar.className = 'avatar';
   avatar.textContent = (message.name || '?')
      .trim().charAt(0).toUpperCase();

   const body = document.createElement('div');
   body.className = 'message-body';

   const name = document.createElement('strong');
   name.textContent = message.name?.trim();

   const text = document.createElement('p');
   text.textContent = message.text?.trim();

   const time = document.createElement('small');
   time.textContent = new Date(message.timeStamp).toLocaleString();

   body.append(name, text, time);
   div.append(avatar, body);

   messageContainer.appendChild(div);

   messageContainer.scrollTop = messageContainer.scrollHeight;
}

async function loadMessages() {
   const response = await fetch('/api/messages');
   const messages = await response.json();

   messageContainer.innerHTML = '';

   if (messages.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'No messages yet. Be the first to say hi!';

      messageContainer.appendChild(empty);
      return;
   }
   messages.forEach(displayMessage);
}

socket.on('newMessage', (message) => {
   console.log('New message received:', message);

   displayMessage(message);
});
loadMessages();

form.addEventListener('submit', async (e) => {
   e.preventDefault();

   const text = document.getElementById('text').value.trim();

   const response = await fetch('/api/messages', {
      method: 'POST',
      headers: {
         'Content-Type': 'application/json'
      },
      body: JSON.stringify({
         name: nickname,
         text
      })
   });

   if (response.ok) {
      document.getElementById('text').value = '';
      document.getElementById('text').focus();
   }
});