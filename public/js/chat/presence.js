import { socket } from './socket.js';
import { messageContainer } from './dom.js';
import { CLS } from './styles.js';

let presenceNotifications = new Map();

function displayNotice(message) {
   const notice = document.createElement('div');
   notice.className = `${CLS.notice} presence-notice`;
   notice.textContent = message.text;

   messageContainer.appendChild(notice);
   messageContainer.scrollTop = messageContainer.scrollHeight;
}


export function renderPresenceNotifications() {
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

socket.on('presence history', (notifications) => {
   presenceNotifications = new Map(
      notifications.map(notification => [
         notification.id,
         notification
      ])
   );
});