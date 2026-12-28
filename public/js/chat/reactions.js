import { socket } from './socket.js';
import { nickname } from './session.js';
import { messageContainer } from './dom.js';

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🎉'];

function toggleReaction(messageId, emoji) {
   socket.emit('toggle reaction', { messageId, emoji });
}

function makeButton(text, className) {
   const button = document.createElement('button');
   button.type = 'button';
   button.textContent = text;
   button.className = className;
   return button;
}


function showReactions(area, reactions) {
   const chips = area.querySelector('.chips');
   const isOwn = area.dataset.own === 'true';
   chips.textContent = '';

   Object.entries(reactions).forEach(([emoji, names]) => {
      const mine = names.includes(nickname.trim());
      const color = mine ? 'border-teal-500 bg-teal-200' : 'border-slate-200 bg-white';

      const chip = makeButton(`${emoji} ${names.length}`, `rounded-full border px-2 text-xs text-slate-700 shadow-sm ${color}`);
      chip.title = names.join(', ');
      chip.disabled = isOwn;
      chip.onclick = () => toggleReaction(Number(area.dataset.id), emoji);
      chips.appendChild(chip);
   });
}


export function addReactionArea(column, row, message, isOwn) {
   const area = document.createElement('div');
   area.className = 'reaction-area flex flex-col items-start gap-1 px-[5px]';
   area.dataset.id = message.id;
   area.dataset.own = isOwn;

   const chips = document.createElement('div');
   chips.className = 'chips flex flex-wrap gap-1';
   area.appendChild(chips);

   if (!isOwn) {
      
      const openBtn = makeButton('', 'shrink-0 rounded-full border border-slate-200 bg-white px-2 py-1 text-xs shadow-sm hover:bg-teal-50 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100');

      openBtn.innerHTML = `<ion-icon name="happy-outline" class="w-4 h-4"></ion-icon>`
      openBtn.setAttribute('aria-label', 'Add reaction');

      const bar = document.createElement('div');
      bar.className = 'emoji-bar hidden w-fit max-w-full flex-wrap animate-pop bg-white mb-1 rounded-xl';

      EMOJIS.forEach((emoji) => {
         const button = makeButton(emoji, 'rounded-full p-1 text-lg hover:bg-teal-100');
         button.onclick = () => {
            toggleReaction(message.id, emoji);
            bar.classList.replace('flex', 'hidden');
         };
         bar.appendChild(button);
      });

      openBtn.onclick = () => {
         const isClosed = bar.classList.contains('hidden');
         bar.classList.toggle('hidden', !isClosed);
         bar.classList.toggle('flex', isClosed);
         if (isClosed) bar.scrollIntoView({ block: 'nearest' });
      };

      row.appendChild(openBtn);
      area.appendChild(bar);
   }

   column.appendChild(area);
   showReactions(area, message.reactions || {});
}


socket.on('reaction updated', ({ messageId, reactions }) => {
   const area = messageContainer.querySelector(`.reaction-area[data-id="${messageId}"]`);
   if (!area) return;

   const box = messageContainer;
   const wasAtBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 50;

   showReactions(area, reactions);

   if (wasAtBottom) box.scrollTop = box.scrollHeight;
});