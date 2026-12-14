const form = document.getElementById('nicknameForm');
const nicknameInput = document.getElementById('nickname');

form.addEventListener('submit', (e) => {
   e.preventDefault();

   const nickname = nicknameInput.value.trim();

   if (!nickname) window.location.href = '/';

   sessionStorage.setItem('nickname', nickname);

   window.location.href = '/chat';
});
