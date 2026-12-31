// "Keep the screen on" switch on recipe pages (Screen Wake Lock API).
(function () {
  const row = document.getElementById('wake-lock');
  // Stays hidden where the browser can't do it (or the page isn't on https).
  if (!row || !('wakeLock' in navigator)) return;

  const button = row.querySelector('button');
  let wanted = false;
  let lock = null;
  let requesting = false;

  function setWanted(value) {
    wanted = value;
    button.setAttribute('aria-checked', String(value));
  }

  async function acquire() {
    if (!wanted || lock || requesting || document.visibilityState !== 'visible') return;
    requesting = true;
    try {
      const newLock = await navigator.wakeLock.request('screen');
      // Switched off while the request was pending.
      if (!wanted) {
        newLock.release();
        return;
      }
      lock = newLock;
      newLock.addEventListener('release', () => {
        if (lock !== newLock) return; // We released it ourselves.
        lock = null;
        // Released while still on screen (e.g. low battery): don't claim it's on.
        // When the page was merely hidden, visibilitychange takes the lock again.
        if (document.visibilityState === 'visible') setWanted(false);
      });
    } catch (error) {
      // Refused, e.g. in battery saver mode. If the page got hidden, retry on return.
      if (document.visibilityState === 'visible') setWanted(false);
    } finally {
      requesting = false;
    }
  }

  button.addEventListener('click', () => {
    setWanted(!wanted);
    if (wanted) {
      acquire();
    } else if (lock) {
      const oldLock = lock;
      lock = null;
      oldLock.release();
    }
  });

  document.addEventListener('visibilitychange', acquire);

  row.hidden = false;
})();
