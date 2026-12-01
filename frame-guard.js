// GitHub Pages cannot send a frame-ancestors header. Suppress the UI in an iframe.
if (window.self !== window.top) {
  document.documentElement.style.display = 'none';
  document.documentElement.inert = true;
}
