const player = document.getElementById('player');
  const btn = document.getElementById('toggle');
  const vol = document.getElementById('vol');
  const msg = document.getElementById('msg');
  const placeholder = msg.dataset.placeholder; // set the placeholder in the HTML (data-placeholder="Write a message...")
  const KEY = 'focus-msg-v1'; // key used for localStorage
  const MAX_LINES = 2; // maximum number of lines allowed in the message box
  const VOLUME_DELTA = 0.05; // volume change step
  let lastValid = ''; // last valid text content to revert to if needed

  function getCSSVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  // Placeholder handling
  // =========================
  function showPlaceholder() {
    // If there is no visible text, show the placeholder and change some text styles
    if (!msg.textContent.trim()) {
      msg.classList.remove('has-text');
      msg.textContent = placeholder;
      msg.dataset.showingPlaceholder = 'true';
      msg.style.color = getCSSVar('--placeholder');
    }
  }

  function hidePlaceholder() {
    if (msg.dataset.showingPlaceholder === 'true') {
      msg.textContent = '';
      msg.dataset.showingPlaceholder = 'false';
      msg.style.color = getCSSVar('--fg');
    }
  }

  function updateTextState() {
    // determine which state to show based on content
    if (msg.textContent.trim()) {
      hidePlaceholder();
    } else {
      showPlaceholder();
    }
  }

  // Handle text input
  // Enforce line count and save to localStorage
  // =========================
  function getLineCount(el) {
    // Select the content of the element
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = range.getClientRects();
    
    // Find all unique Y positions of the rectangles
    const ys = new Set();
    for (const r of rects) ys.add(Math.round(r.top));
    return ys.size || (el.textContent ? 1 : 0);
  }


  function placeCaretEnd(el){
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  
  function enforceLineCount() {
    const lines = getLineCount(msg);
    if (lines <= MAX_LINES) {
      lastValid = msg.textContent; // store plain text; wrapping is visual
    }
    // Revert to last valid and restore caret
    msg.textContent = lastValid;
    placeCaretEnd(msg);
  }

  // Handle input events
  ['input','paste','drop'].forEach(e => {
    msg.addEventListener(e, () => {
      // Delay until DOM updates for paste since we have to check line count based on rendered text
      requestAnimationFrame(() => {
        enforceLineCount()
        localStorage.setItem(KEY, msg.textContent.trim());
      });
    })
  });

  // Placeholder/focus handlers
  msg.addEventListener('focus', () => { if (msg.dataset.showingPlaceholder === 'true') hidePlaceholder(); });
  msg.addEventListener('blur', updateTextState);

  // Initial State
  // Load saved text or show placeholder
  // =========================
  const saved = localStorage.getItem(KEY);
  if (saved && saved !== '') {
    hidePlaceholder();
    msg.classList.add('has-text');
    msg.textContent = saved;
  } else {
    showPlaceholder();
  }

  // Audio Controls
  // =========================
  player.volume = parseFloat(vol.value);
  vol.addEventListener('input', () => player.volume = parseFloat(vol.value));

  function setBtnPlaying(p) { btn.textContent = p ? 'Pause' : 'Play'; btn.setAttribute('aria-label', p ? 'Pause' : 'Play'); }

  async function toggle(){
    if (player.paused) { try { await player.play(); setBtnPlaying(true); } catch(e){} }
    else { player.pause(); setBtnPlaying(false); }
  }

  function adjustVolume(delta) {
    player.volume = Math.min(Math.max(player.volume + delta, 0), 1);
    vol.value = player.volume; // Update slider
  }

  btn.addEventListener('click', toggle);

  document.addEventListener('keydown', (e) => {
    // Ensure the pressing "p" or "Space" doesn't trigger if the message input is focused
    if (document.activeElement === msg) return;
    // Play/pause
    if (e.code === 'Space' || e.key.toLowerCase() === 'p') { e.preventDefault(); toggle(); }
    // Volume up/down
    else if (e.code === 'ArrowUp' || e.key.toLowerCase() === 'arrowup') { e.preventDefault(); adjustVolume(0.05); }
    else if (e.code === 'ArrowDown' || e.key.toLowerCase() === 'arrowdown') { e.preventDefault(); adjustVolume(-0.05); }
  });

  // Handle browser triggered play/pause
  player.addEventListener('play', () => setBtnPlaying(true));
  player.addEventListener('pause', () => setBtnPlaying(false));