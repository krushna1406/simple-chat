import { socket } from './socket.js';
import { form, input, messageContainer, roomSubtitle, typingBubble, typingAvatar } from './dom.js';

const STOP_DELAY = 1500;

let isTyping = false;
let stopTimer = null;
const typers = new Map(); 

function stopTyping() {
   clearTimeout(stopTimer);
   if (!isTyping) return;

   isTyping = false;
   socket.emit('stop typing');
}

input.addEventListener('input', () => {
   if (!input.value.trim()) {
      stopTyping();
      return;
   }


   if (!isTyping) {
      isTyping = true;
      socket.emit('typing');
   }

   clearTimeout(stopTimer);
   stopTimer = setTimeout(stopTyping, STOP_DELAY);
});

form.addEventListener('submit', stopTyping);

function showTypers() {
   const names = [...typers.values()];
   let text = 'Chat with everyone in this room';

   if (names.length === 1) {
      text = `${names[0]} is typing...`;
   } else if (names.length === 2) {
      text = `${names[0]} and ${names[1]} are typing...`;
   } else if (names.length > 2) {
      text = 'Several people are typing...';
   }


   roomSubtitle.textContent = text;
   roomSubtitle.classList.toggle('text-teal-600', names.length > 0);
   roomSubtitle.classList.toggle('font-semibold', names.length > 0);


   const box = messageContainer;
   const wasAtBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 50;

   typingBubble.classList.toggle('hidden', names.length === 0);
   typingAvatar.textContent = names.length ? names[0].charAt(0).toUpperCase() : '';

   if (wasAtBottom) box.scrollTop = box.scrollHeight;
}

socket.on('typing', (user) => {
   typers.set(user.id, user.name);
   showTypers();
});

socket.on('stop typing', (user) => {
   typers.delete(user.id);
   showTypers();
});


socket.on('room joined', () => {
   clearTimeout(stopTimer);
   isTyping = false;
   typers.clear();
   showTypers();
});