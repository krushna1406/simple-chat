import { socket } from './socket.js';
import { sidebar, openMenuBtn, closeMenuBtn } from './dom.js';

sidebar.classList.add('max-md:-translate-x-full');

openMenuBtn.addEventListener('click', () => {
   sidebar.classList.remove('max-md:-translate-x-full');
});

function closeMenu() {
   sidebar.classList.add('max-md:-translate-x-full');
}

closeMenuBtn.addEventListener('click', closeMenu);
socket.on('room joined', closeMenu);