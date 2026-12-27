// One browser owns the physics. Guests send controls, never positions or hits.
const roomAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomPrefix = 'fuscarun-v1-';
const validRoom = /^[A-HJ-NP-Z2-9]{6}$/;

function initRooms() {
 // Register after the handlers that update driveKeys in initUI.
 queueMicrotask(() => {
  for (const event of ['keydown','keyup','blur']) window.addEventListener(event,sendRoomKeys);
 });
 $('lan').onclick = () => roomMenu();
 const invite = new URLSearchParams(location.hash.slice(1));
 const code = (invite.get('sala') || '').toUpperCase();
 if (validRoom.test(code) || location.hash === '#multiplayer') roomMenu(code);
}

function roomMenu(code = '', warning = '') {
 state = 'network';
 showPanel('Serra do Poente  /  2 a 10 pilotos', 'MULTIPLAYER',
  '<label for="nick">Nome do piloto</label><input id="nick" maxlength="16" autocomplete="off" placeholder="Seu nome">' +
  '<label for="roomCode">Código para entrar em uma sala</label>' +
  '<input id="roomCode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Deixe vazio para criar">' +
  '<div id="warn" role="alert"></div><p class="netText">Use a internet para conectar os pilotos. Quem cria a sala precisa manter o jogo aberto.</p>',
  [[code ? 'Entrar na sala' : 'Criar sala', connectRoom], ['Voltar', menu]]);
 try { $('nick').value = localStorage.getItem('fuscarun.nick') || ''; } catch {}
 $('roomCode').value = code;
 $('roomCode').oninput = () => {
  $('roomCode').value = $('roomCode').value.toUpperCase().replace(/\s/g, '');
  document.querySelector('#panel .primary').textContent = $('roomCode').value ? 'Entrar na sala' : 'Criar sala';
 };
 for (const field of [$('nick'), $('roomCode')]) {
  field.onkeydown = e => {
   if (e.key === 'Enter') connectRoom();
   if (e.key === 'Escape') menu();
  };
 }
 txt('warn', warning);
}

function cleanNick(value) {
 return String(value || '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0,16);
}

function connectRoom() {
 if (net) return;
 const name = cleanNick($('nick').value);
 const code = $('roomCode').value.trim().toUpperCase();
 if (!name) { txt('warn','Digite seu nome.'); return; }
 if (code && !validRoom.test(code)) { txt('warn','Confira as seis letras ou números do código.'); return; }
 if (!window.Peer || !window.RTCPeerConnection) {
  txt('warn','Este navegador precisa oferecer WebRTC. Tente abrir no Chrome ou Safari atualizado.');
  return;
 }
 $('nick').blur();
 $('roomCode').blur();
 soundSetup();
 landscape();
 const hosting = !code;
 const randomCode = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => roomAlphabet[b % 32]).join('');
 const n = net = {
  online:true, hosting, name, code:code || randomCode, round:0, panel:'', order:[],
  remotes:new Map(), stamp:Infinity, guests:new Map(), inputs:new Map(), nextId:1,
  last:performance.now(), data:{players:[]}
 };
 showPanel('FuscaRun  /  Multiplayer', hosting ? 'CRIANDO SALA' : 'CONECTANDO',
  '<p>Conectando os pilotos…</p>', [['Cancelar', () => leaveRoom()]]);
 n.deadline = setTimeout(() => {
  if (net === n) leaveRoom('A conexão demorou. Confira o código e tente usar o mesmo Wi-Fi.');
 }, 22000);
 const id = hosting ? roomPrefix + n.code : crypto.getRandomValues(new Uint32Array(4)).join('-');
 try {
  n.peer = new Peer(id, {secure:true, debug:0});
 } catch {
  leaveRoom('Falha ao abrir a conexão. Confira o navegador e a internet.');
  return;
 }
 n.peer.on('error', error => {
  if (net !== n) return;
  if (n.self && ['peer-unavailable','webrtc','network','socket-error'].includes(error.type)) return;
  const errors = {
   'peer-unavailable':'Sala não encontrada. Confira o código com o organizador.',
   'unavailable-id':'Código ocupado. Tente criar a sala novamente.'
  };
  leaveRoom(errors[error.type] || 'Falha de conexão. Verifique sua internet e tente novamente.');
 });
 n.peer.on('disconnected', () => {
  if (net !== n || n.peer.destroyed) return;
  if (!n.self) { leaveRoom('Conexão interrompida. Tente novamente.'); return; }
  n.reconnect = setTimeout(() => {
   if (net === n && n.peer.disconnected && !n.peer.destroyed) n.peer.reconnect();
  }, 1800);
 });
 n.peer.on('connection', connection => {
  if (net !== n || !hosting || connection.label !== 'fuscarun') { connection.close(); return; }
  acceptGuest(n, connection);
 });
 n.peer.on('open', () => {
  if (net !== n || n.started) return;
  n.started = true;
  if (hosting) {
   clearTimeout(n.deadline);
   n.data = {host:1, me:1, round:0, racing:false, players:[driver(1,name,paintIndex,0)]};
   publishRoom(n);
  } else {
   const connection = n.server = n.peer.connect(roomPrefix + code, {
    label:'fuscarun', reliable:true, serialization:'raw'
   });
   connection.on('open', () => sendPacket(connection, {join:name, color:paintIndex, compact:1}));
   connection.on('data', value => receiveRace(n, value));
   const lost = () => { if (net === n) leaveRoom('O organizador saiu ou a conexão caiu.'); };
   connection.on('close', lost);
   connection.on('error', lost);
  }
  n.timer = setInterval(() => roomTick(n), 33);
 });
}

function leaveRoom(warning) {
 const n = net;
 if (!n?.online) return;
 net = null;
 clearTimeout(n.deadline);
 clearTimeout(n.reconnect);
 clearInterval(n.timer);
 n.peer?.destroy();
 clearCars(n);
 quality=1;log=0;fit();
 carPaint(paintIndex);
 menu();
 if (warning) roomMenu(n.hosting ? '' : n.code, warning);
}

window.addEventListener('pagehide', () => {
 if (net?.online) leaveRoom();
});

function sendPacket(connection, data) {
 if (connection.open) connection.send(JSON.stringify(data));
}

function parsePacket(value, limit) {
 if (typeof value !== 'string' || value.length > limit) return null;
 try { return JSON.parse(value); } catch { return null; }
}

function acceptGuest(n, connection) {
 let id = 0;
 const drop = () => {
  if (net !== n || !n.guests.delete(id)) return;
  n.inputs.delete(id);
  const race = n.data;
  race.players = race.players.filter(d => d.id !== id || (race.racing && d.finish));
  if (race.racing && !n.guests.size && !race.players.some(d => d.finish)) {
   n.data = {host:1,me:1,round:n.round,racing:false,players:[n.self]};
  }
  publishRoom(n);
 };
 connection.on('close', drop);
 connection.on('error', drop);
 const timeout = setTimeout(() => { if (!id) connection.close(); }, 15000);
 connection.on('data', value => {
  if (net !== n) return;
  const data = parsePacket(value, 256);
  if (!data) return;
  if (!id) {
   clearTimeout(timeout);
   const name = cleanNick(data.join);
   const race = n.data;
   let reason = '';
   if (race.racing) reason = 'Aguarde a próxima largada.';
   else if (race.players.length >= colors.length) reason = 'Sala cheia. Já há dez pilotos.';
   else if (!name || race.players.some(d => d.name.toLowerCase() === name.toLowerCase())) reason = 'Escolha outro nome para entrar.';
   if (reason) {
    sendPacket(connection, {error:reason});
    setTimeout(() => connection.close(), 500);
    return;
   }
   let color = Number.isInteger(data.color) && colors[data.color] ? data.color : 0;
   while (race.players.some(d => d.color === color)) color = (color + 1) % colors.length;
   id = ++n.nextId;
   n.guests.set(id, {connection, last:performance.now(), compact:data.compact === 1});
   race.players.push(driver(id,name,color,0));
   publishRoom(n);
   return;
  }
  const guest = n.guests.get(id);
  if (!guest) return;
  guest.last = performance.now();
  if (!n.data.racing || data.round !== n.round) return;
  n.inputs.set(id, data.keys & 31);
  if (data.fire === 1 || data.fire === -1) {
   const player = n.data.players.find(d => d.id === id);
   const warning = launchPower(n.data, player, data.fire);
   if (warning) sendPacket(connection, {warning});
  }
 });
}

// Each update stands on its own, even if the previous one was skipped.
// Only send what the guest displays. Keep physics and AI state on the host.
const displayFields = [
 'id','name','color','s','x','v','vx','yaw','steer','bank','pitch','gear',
 'rev','drive','shift','skid','brake','rail','shock','power','nextGate',
 'finish','place','contacts','hits'
];
const crashFields = ['damage','loss','force','side','nose','eventName',
 'contactTime','contactS','contactX','contactForce'];
function packDriver(d) {
 const row = displayFields.map(k => d[k]);
 if (d.hits) for (const k of crashFields) row.push(d[k]);
 return row;
}
function unpackDriver(row) {
 if (!Array.isArray(row) || (row.length !== displayFields.length &&
     row.length !== displayFields.length + crashFields.length)) return null;
 const d = {damage:[0,0,0,0,0,0],loss:0,contactTime:-5};
 let i = 0;
 for (const k of displayFields) d[k] = row[i++];
 if (d.hits) for (const k of crashFields) d[k] = row[i++];
 return Array.isArray(d.damage) && d.damage.length === 6 ? d : null;
}

function receiveRace(n, value) {
 if (net !== n) return;
 const r = parsePacket(value, 32000);
 if (!r) return;
 if (typeof r.error === 'string') { leaveRoom(r.error.slice(0,120)); return; }
 if (typeof r.warning === 'string') { message(r.warning.slice(0,80),1); return; }
 if (!Array.isArray(r.players) || r.players.length > colors.length) return;
 if (r.compact === 1) r.players = r.players.map(unpackDriver);
 if (!r.players.every(p => p && Number.isSafeInteger(p.id) && Number.isInteger(p.color) && colors[p.color]) ||
     !r.players.some(p => p.id === r.me)) return;
 for (const d of r.players) d.name = cleanNick(d.name);
 clearTimeout(n.deadline);
 const now = performance.now();
 // Follow the host clock instead of restarting prediction on every late packet.
 let stamp = now;
 if (r.racing && n.data.racing && r.round === n.round && Number.isFinite(r.time)) {
  const expected = n.stamp + 1000 * (r.time - n.data.time);
  if (Math.abs(now - expected) < 120) stamp = Math.min(now, expected + (now - expected)*.08);
 }
 n.data = r;
 n.last = now;
 n.stamp = stamp;
 processRoom(n,r);
}

function roomKeys() {
 if (!active() || document.hidden || net.confirm) return 0;
 const k = driveKeys;
 return (throttle()?1:0) | (k.KeyS||k.ArrowDown?2:0) |
  (k.KeyA||k.ArrowLeft?4:0) | (k.KeyD||k.ArrowRight?8:0) | (k.Space?16:0);
}

function startGrid(n) {
 const count = n.data.players.length;
 const rows = count <= 4 ? [count] : count <= 8 ? [Math.ceil(count/2),floor(count/2)] : [3,count-6,3];
 const lanes = [[],[],[-1.45,1.45],[0,-2.75,2.75],[-1.16,1.16,-3.48,3.48]];
 const players = n.data.players.map((old,index) => {
  let slot = (index + n.round * (count - rows[0])) % count;
  let row = 0;
  while (slot >= rows[row]) { slot -= rows[row]; row++; }
  const d = driver(old.id,old.name,old.color,lanes[rows[row]][slot]);
  d.s = 6.5 * (rows.length - 1 - row);
  return d;
 });
 shuffleHerd();
 n.inputs.clear();
 n.data = {...makeRace(n.round+1,1,players,crossings), host:1, racing:true};
 n.last = performance.now();
 publishRoom(n);
}

function roomAction(n, action) {
 if (action === 'start' && n.hosting && !n.data.racing && n.data.players.length > 1) {
  startGrid(n);
 } else if (action === 'reset' && n.hosting && n.data.complete) {
  n.data = {me:1,host:1,round:n.round,racing:false,
   players:n.data.players.filter(d => d.id === 1 || n.guests.has(d.id))};
  publishRoom(n);
 } else if (n.data.racing && (action === 'ahead' || action === 'behind')) {
  const fire = action === 'ahead' ? 1 : -1;
  if (!n.hosting) {
   sendPacket(n.server,{round:n.round, keys:roomKeys(), fire});
   return;
  }
  const warning = launchPower(n.data,n.self,fire);
  if (warning) message(warning,1);
 }
}

function publishRoom(n) {
 const race = n.data;
 race.complete = race.racing && race.players.every(d => d.finish);
 // Physics runs at 120 Hz in batches. Predict between ticks on the host too.
 n.stamp = race.racing ? n.last - race.partial * 1000 : Infinity;
 processRoom(n,race);
 // Older guests still receive the original object format.
 const {cooldown,partial,me,...snapshot} = race;
 const encode = data => JSON.stringify(data, (key,value) =>
  typeof value === 'number' ? round(value * 10000)/10000 : value).slice(1);
 let packed, ordinary;
 for (const [id,guest] of n.guests) {
  const connection = guest.connection;
  if (!connection.open) continue;
  if (race.racing && !race.complete && connection.dataChannel.bufferedAmount > 4096) continue;
  const payload = guest.compact && race.racing
   ? (packed ??= encode({...snapshot,compact:1,players:race.players.map(packDriver)}))
   : (ordinary ??= encode(snapshot));
  connection.send('{"me":'+id+','+payload);
 }
}

// Keyboard changes should not wait for the next 33 ms heartbeat.
function sendRoomKeys() {
 const n = net;
 if (!n?.online || n.hosting || !n.data.racing || n.data.complete) return;
 const keys = roomKeys();
 if (keys === n.keys) return;
 sendPacket(n.server,{round:n.round,keys});
 n.keys = keys;
 n.sent = performance.now();
}

function roomTick(n) {
 if (net !== n || !n.self) return;
 const now = performance.now();
 const racing = n.data.racing && !n.data.complete;
 if (!n.hosting) {
  if (now - n.last > 20000) { leaveRoom('A sala deixou de responder.'); return; }
  const keys = roomKeys();
  if (n.keys !== keys || now - n.sent > (racing ? 160 : 1400) || !n.sent) {
   sendPacket(n.server,{round:n.round,keys});
   n.keys = keys;
   n.sent = now;
  }
  return;
 }
 for (const [id,guest] of n.guests) {
  if (now - guest.last > 900) n.inputs.set(id,0);
  if (now - guest.last > 20000) guest.connection.close();
 }
 if (!racing && now - n.last < 1000) return;
 if (racing) {
  const race = n.data;
  n.inputs.set(1,roomKeys());
  race.partial += clamp((now - n.last)/1000,0,.25);
  while (race.partial >= fixed) {
   race.partial -= fixed;
   soloStep(race,null,n.inputs);
  }
 }
 n.last = now;
 publishRoom(n);
}
