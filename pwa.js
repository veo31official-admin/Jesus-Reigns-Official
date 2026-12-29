(() => {
  'use strict';
  let deferredPrompt = null;
  const button = document.getElementById('installAppBtn');
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (button && !isStandalone()) {
    button.classList.remove('hidden');
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      deferredPrompt = event;
      button.classList.remove('hidden');
    });
    button.addEventListener('click', async () => {
      if (!deferredPrompt) {
        alert('To install Jesus Reigns: open this site in Chrome, tap the three-dot menu, then choose “Install app” or “Add to Home screen”.');
        return;
      }
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      button.classList.add('hidden');
    });
    window.addEventListener('appinstalled', () => {
      button.classList.add('hidden');
      deferredPrompt = null;
    });
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('/service-worker.js', {scope:'/'})
      .then(registration => registration.update())
      .catch(error => console.warn('PWA service worker registration failed:', error)));
  }
})();
