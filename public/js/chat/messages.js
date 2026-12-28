import { socket } from './socket.js';
import { nickname } from './session.js';
import { form, messageContainer, input, sendBtn, picker } from './dom.js';
import { CLS } from './styles.js';
import { renderPresenceNotifications } from './presence.js';
import { addReactionArea } from './reactions.js';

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

   // The column holds the row (bubble + reaction button) and the reactions below it
   const column = document.createElement('div');
   column.className = `${CLS.column} ${isOwnMessage ? CLS.columnOwn : ''}`;

   const row = document.createElement('div');
   row.className = CLS.row;
   row.appendChild(body);

   column.appendChild(row);
   div.appendChild(column);
   addReactionArea(column, row, message, isOwnMessage);

   messageContainer.appendChild(div);
   messageContainer.scrollTop = messageContainer.scrollHeight;
}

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

// Send stays disabled while the input is empty
function updateSendButton() {
   sendBtn.disabled = !input.value.trim();
}

input.addEventListener('input', updateSendButton);

socket.on('message error', (text) => alert(text));

document.getElementById('btn').onclick = () => (picker.hidden = !picker.hidden);
   picker.addEventListener('emoji-click', (e) => {
   input.value += e.detail.unicode;
   updateSendButton();
});

form.addEventListener('submit', (e) => {
   e.preventDefault();

   const textInput = document.getElementById('text');
   const text = textInput.value.trim();

   if (!text) return;

   socket.emit('chat message', text);

   textInput.value = '';
   updateSendButton();
   picker.hidden = true;
   textInput.focus();
});