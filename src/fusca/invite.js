function escapeName(value) {
 return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function invitePanel(n) {
 const localFile = location.protocol === 'file:';
 const instruction = localFile
  ? 'Abra este mesmo jogo no outro aparelho e digite o código acima.'
  : 'Leia o QR no outro celular ou envie o link da sala.';
 return '<div id="invitation"><div id="qr"></div><div class="inviteDetails">' +
  '<p class="netText">' + instruction + '</p>' +
  '<div id="share"><input id="invite" aria-label="Convite da sala" readonly>' +
  '<button id="copy">Copiar</button></div></div></div>';
}

function setupInvite(n) {
 const url = new URL(location.href);
 url.hash = n.code ? 'sala=' + n.code : '';
 const localFile = url.protocol === 'file:';
 const input = $('invite');
 input.value = localFile ? n.code : url.href;
 input.onclick = () => input.select();
 if (!localFile) {
  const qr = qrcode(0, 'M');
  qr.addData(url.href);
  qr.make();
  $('qr').innerHTML = qr.createSvgTag({scalable: true, margin: 8, cellSize: 2});
 }
 const button = $('copy');
 button.onclick = async () => {
  let copied = false;
  try {
   await navigator.clipboard.writeText(input.value);
   copied = true;
  } catch {
   input.select();
   try { copied = document.execCommand('copy'); } catch {}
  }
  button.textContent = copied ? 'Copiado' : 'Selecione';
  setTimeout(() => { button.textContent = 'Copiar'; }, 1800);
 };
}
