export const nickname = sessionStorage.getItem('nickname');
if (!nickname) {
   window.location.replace('/');
}

export let clientId = sessionStorage.getItem('chatpulseClientId');
if (!clientId) {
   clientId = crypto.randomUUID();
   sessionStorage.setItem('chatpulseClientId', clientId);
}