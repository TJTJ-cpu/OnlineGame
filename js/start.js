// Start screen: pick Us Two (games for a couple on a call) or Us All (party games for a group).
// Invite links and rooms that are still open skip straight to the right one.
const app = document.getElementById('app');
const params = new URLSearchParams(location.search);

// Make the phone check for the newest files on every visit (see sw.js).
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

function open(kind) {
  document.body.classList.toggle('all', kind === 'all');
  return kind === 'all' ? import('./group.js') : import('./main.js');
}

function inRoom(key) {
  try { return !!(JSON.parse(sessionStorage.getItem(key)) || {}).code; } catch { return false; }
}

function chooser() {
  app.innerHTML = `<div class="screen center">
    <h1 class="logo">Let’s play</h1><p class="tag">Who’s playing?</p>
    <div class="choose">
      <button class="pick two" data-kind="two"><span class="emoji">💞</span><span><b>Us Two</b><small>Little games for the two of you on a call</small></span></button>
      <button class="pick all" data-kind="all"><span class="emoji">🎉</span><span><b>Us All</b><small>Party games for 3–10 friends in one room</small></span></button>
    </div>
  </div>`;
  app.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => open(b.dataset.kind)));
}

if (params.get('all')) open('all');
else if (params.get('room')) open('two');
else if (inRoom('usall-session')) open('all');
else if (inRoom('ustwo-session')) open('two');
else chooser();
