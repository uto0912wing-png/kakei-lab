(function () {
  var D = window.SIM_DATA;
  function yen(n) { return Math.round(n).toLocaleString('ja-JP'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(id, d) { var v = parseFloat(document.getElementById(id).value); return isNaN(v) || v < 0 ? d : v; }

  // データ料金（その月に必要なGBを満たすいちばん安い形）
  function dataPrice(c, gb) {
    if (c.toppings) {
      var best = null, a = c.toppings[0], b = c.toppings[1];
      for (var nb = 0; nb <= Math.ceil(gb / b[0]) + 1; nb++) {
        var rest = Math.max(0, gb - nb * b[0]);
        var na = Math.ceil(rest / a[0]);
        var p = na * a[1] + nb * b[1];
        if (best === null || p < best.p) best = { p: p, label: (nb ? b[0] + 'GB×' + nb : '') + (nb && na ? '＋' : '') + (na ? a[0] + 'GB×' + na : '') };
      }
      return best;
    }
    for (var i = 0; i < c.tiers.length; i++) {
      if (gb <= c.tiers[i][0]) return { p: c.tiers[i][1], label: c.tiers[i][0] >= 9999 ? '無制限' : c.tiers[i][0] + 'GBまで' };
    }
    return null;
  }

  function render() {
    var now = num('sim-now', 0), gb = Math.max(1, num('sim-gb', 1));
    var call = document.querySelector('input[name="sim-call"]:checked').value;
    var ok = [], ng = [];
    D.carriers.forEach(function (c) {
      var d = dataPrice(c, gb);
      if (!d) { ng.push({ c: c, why: gb + 'GBに対応するプランがない' }); return; }
      var add = 0, callNote = c.calls.included || '通話は従量制';
      if (call === 'short' && !c.calls.short) {
        if (c.calls.unlimited == null) { ng.push({ c: c, why: '通話オプションの料金を確認中' }); return; }
        add = c.calls.unlimited; callNote = 'かけ放題オプション込み';
      }
      if (call === 'long') {
        if (c.calls.unlimited == null) { ng.push({ c: c, why: '通話オプションの料金を確認中' }); return; }
        add = c.calls.unlimited; callNote = c.calls.unlimited ? 'かけ放題オプション（月' + yen(c.calls.unlimited) + '円）込み' : c.calls.included;
      }
      ok.push({ c: c, price: d.p + add, label: d.label, callNote: callNote });
    });
    ok.sort(function (x, y) { return x.price - y.price; });

    var sum = document.getElementById('sim-summary');
    if (ok.length && now > 0) {
      var save = (now - ok[0].price) * 12;
      sum.innerHTML = save > 0
        ? '<img src="img/coin.svg" alt="" width="64" height="64"><div><span>今の月' + yen(now) + '円から乗り換えると</span><strong>年間 <b>' + yen(save) + '</b> 円 安くなる</strong><span>いちばん安いのは <em>' + esc(ok[0].c.name) + '</em>（月' + yen(ok[0].price) + '円）</span></div>'
        : '<div><strong>今の料金がいちばん安いかもしれません</strong><span>比べた中で最も安いのは ' + esc(ok[0].c.name) + '（月' + yen(ok[0].price) + '円）です</span></div>';
    } else { sum.innerHTML = ''; }

    var max = ok.length ? Math.max.apply(null, ok.map(function (x) { return x.price; })) : 1;
    var rank = 0;
    var html = ok.map(function (x, i) {
      var save = now > 0 ? (now - x.price) * 12 : 0;
      if (i === 0 || ok[i - 1].price !== x.price) rank = i + 1;
      return '<div class="res"><div class="res-top"><span class="rank">' + rank + '</span><div class="res-name"><strong>' + esc(x.c.name) + '</strong><span class="meta">' + esc(x.c.line) + '・' + esc(x.label) + '</span></div>' +
        '<div class="res-pts">' + yen(x.price) + '<small> 円/月</small></div></div>' +
        '<div class="bar"><i style="width:' + Math.round(x.price / max * 100) + '%"></i></div>' +
        (save > 0 ? '<p class="save">今より年間 <b>' + yen(save) + '円</b> 安い</p>' : '') +
        '<details><summary>条件と注意点</summary><ul><li>通話：' + esc(x.callNote) + '</li>' + x.c.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></details>' +
        '<a class="btn" href="' + esc(x.c.affiliate_url || x.c.official_url) + '" target="_blank" rel="' + (x.c.affiliate_url ? 'sponsored ' : '') + 'noopener">公式サイトで詳しく見る</a></div>';
    }).join('');
    if (ng.length) html += '<p class="note">比較から外したもの：' + ng.map(function (x) { return esc(x.c.name) + '（' + esc(x.why) + '）'; }).join('、') + '</p>';
    document.getElementById('sim-result').innerHTML = html;
  }
  document.querySelectorAll('.tool input').forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
  render();
})();
