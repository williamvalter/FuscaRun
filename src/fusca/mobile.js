const touchDevice = matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const heldButtons = new Map();
let automaticGas = false;

async function landscape() {
 if (!touchDevice) return;
 try {
  if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
  await screenOrientationLock();
 } catch {
  // The layout also works when the browser only supports manual rotation.
 }
}

function screenOrientationLock() {
 return window.screen.orientation?.lock?.('landscape');
}

function setGas(value) {
 automaticGas = value;
 $('autoGas').setAttribute('aria-pressed', String(value));
 txt('autoGas', value ? 'Auto ligado' : 'Auto desligado');
 try { localStorage.setItem('fusca.autoGas', value ? 'on' : 'off') } catch {}
}

function throttle() {
 return driveKeys.KeyW || driveKeys.ArrowUp ||
  (automaticGas && active() && !document.hidden && $('overlay').hidden &&
   !driveKeys.KeyS && !driveKeys.ArrowDown && !driveKeys.Space);
}

function clearControls() {
 driveKeys = {};
 for (const button of heldButtons.values()) button.classList.remove('pressed');
 heldButtons.clear();
}

function releaseControl(event) {
 const button = heldButtons.get(event.pointerId);
 if (!button) return;
 heldButtons.delete(event.pointerId);
 if ([...heldButtons.values()].includes(button)) return;
 driveKeys[button.dataset.k] = false;
 button.classList.remove('pressed');
}

function initControls() {
 if (touchDevice) {
  document.body.classList.add('mobile');
  let enabled = true;
  try { enabled = localStorage.getItem('fusca.autoGas') !== 'off' } catch {}
  setGas(enabled);
  $('autoGas').onclick = () => setGas(!automaticGas);
  $('rotate').onclick = landscape;
  document.addEventListener('fullscreenchange', () => {
   if (document.fullscreenElement) screenOrientationLock()?.catch(() => {});
  });
 }
 for (const button of document.querySelectorAll('[data-k]')) {
  button.onpointerdown = event => {
   event.preventDefault();
   button.setPointerCapture(event.pointerId);
   heldButtons.set(event.pointerId, button);
   driveKeys[button.dataset.k] = true;
   button.classList.add('pressed');
  };
  button.onpointercancel = button.onlostpointercapture = button.onpointerup = releaseControl;
  button.oncontextmenu = event => event.preventDefault();
 }
 window.addEventListener('blur', clearControls);
 document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearControls();
 });
}

function bindPower(id, ahead) {
 const button = $(id);
 button.onpointerdown = event => {
  if (event.button !== 0) return;
  event.preventDefault();
  activatePower(ahead);
 };
 button.onclick = event => {
  if (event.detail === 0) activatePower(ahead);
 };
 button.oncontextmenu = event => event.preventDefault();
}

function showTargets(race, player) {
 for (const [id, sign] of [['frontPower', 1], ['rearPower', -1]]) {
  const button = $(id);
  let distance = Infinity;
  for (const rival of race.players) {
   const gap = (rival.s - player.s) * sign;
   if (!rival.finish && gap > 0 && gap <= 180) distance = min(distance, gap);
  }
  const ready = distance !== Infinity;
  button.classList.toggle('inRange', ready);
  txt(id + 'Range', ready ? max(1, round(distance)) + ' m' : 'Sem alvo');
 }
}
