import { socket } from './socket.js';
import { onlineBtn, onlinePanel, onlineList, onlineText } from './dom.js';

function showPanel(show) {
   onlinePanel.classList.toggle('hidden', !show);
   onlineBtn.setAttribute('aria-expanded', show);
}

onlineBtn.addEventListener('click', () => {
   showPanel(onlinePanel.classList.contains('hidden'));
});

document.addEventListener('click', (e) => {
   if (!onlineBtn.contains(e.target) && !onlinePanel.contains(e.target)) showPanel(false);
});

socket.on('room users', (names) => {
   onlineText.textContent = `${names.length} online`;
   onlineList.textContent = '';

   names.forEach((name) => {
      const item = document.createElement('li');
      item.className = 'truncate rounded-lg px-2 py-1.5 text-slate-700 hover:bg-bubble';
      item.textContent = name;
      onlineList.appendChild(item);
   });
});
