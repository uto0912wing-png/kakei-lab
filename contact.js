// 連絡先のメールアドレスを組み立てる（HTMLに直接書かず、迷惑メールの収集を避ける）
(function () {
  var el = document.getElementById('contact');
  if (!el) return;
  var addr = el.getAttribute('data-u') + '@' + el.getAttribute('data-d');
  var a = document.createElement('a');
  a.href = 'mailto:' + addr;
  a.textContent = addr;
  el.textContent = '';
  el.appendChild(a);
  var note = document.getElementById('contact-note');
  if (note) note.textContent = '';
})();
