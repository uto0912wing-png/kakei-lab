(function () {
  var D = window.CARD_DATA;
  var cats = D.categories;
  var catLabel = {};
  cats.forEach(function (c) { catLabel[c.id] = c.label.replace(/（.*）/, ''); });

  function opts() {
    return {
      touch: document.getElementById('opt-touch').checked,
      prime: document.getElementById('opt-prime').checked,
      age: document.getElementById('opt-age').checked
    };
  }
  function spend() {
    var s = {};
    document.querySelectorAll('input[data-cat]').forEach(function (el) {
      var v = parseInt(el.value, 10);
      s[el.getAttribute('data-cat')] = isNaN(v) || v < 0 ? 0 : v;
    });
    return s;
  }
  function rate(card, cat, o) {
    if (card.touch && card.touch.categories.indexOf(cat) >= 0 && o.touch) return card.touch.rate;
    if (card.prime && card.prime.category === cat) return o.prime ? card.prime.prime : card.prime.non_prime;
    if (card.rates && card.rates[cat] != null) return card.rates[cat];
    return card.base;
  }
  function yearly(m, r) { return Math.round(m * 12 * r / 100); }
  function yen(n) { return n.toLocaleString('ja-JP'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // カードの見た目：提携後に公式画像（card.image）が入ればそれを使い、なければオリジナルのイラスト
  var PAL = { 'rakuten': ['#ff8a8a', '#e5484d'], 'smbc-nl': ['#34c39a', '#0b6f56'], 'paypay': ['#ffb38a', '#f0603c'], 'jcb-w': ['#6b7a90', '#2b3442'], 'recruit': ['#7fb2ff', '#2f6fd6'], 'amazon-mc': ['#ffd76a', '#e09a00'] };
  function face(card) {
    if (card.image) return '<img class="face" src="' + esc(card.image) + '" alt="' + esc(card.name) + 'の券面" width="96" height="60">';
    var c = PAL[card.id] || ['#9aa3b2', '#667085'];
    return '<span class="face mini" style="background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')" aria-hidden="true"><i></i></span>';
  }
  function link(card) {
    var aff = !!card.affiliate_url;
    return '<a class="btn" href="' + esc(card.affiliate_url || card.official_url) + '" target="_blank" rel="' + (aff ? 'sponsored ' : '') + 'noopener">公式サイトで詳しく見る</a>';
  }

  function render() {
    var o = opts(), s = spend();
    var ok = [], ng = [];
    D.cards.forEach(function (card) {
      if (card.age_max && !o.age) { ng.push(card); return; }
      var rows = cats.map(function (c) {
        var r = rate(card, c.id, o);
        return { cat: c.id, rate: r, pts: yearly(s[c.id], r) };
      });
      var total = rows.reduce(function (a, b) { return a + b.pts; }, 0);
      ok.push({ card: card, rows: rows, total: total });
    });
    ok.sort(function (a, b) { return b.total - a.total; });
    var max = ok.length ? Math.max(ok[0].total, 1) : 1;

    // おすすめの2枚
    var best = null;
    for (var i = 0; i < ok.length; i++) for (var j = i + 1; j < ok.length; j++) {
      var use = {}, t = 0;
      cats.forEach(function (c, k) {
        var a = ok[i].rows[k], b = ok[j].rows[k];
        var w = a.rate >= b.rate ? ok[i] : ok[j];
        use[c.id] = w.card.name; t += Math.max(a.pts, b.pts);
      });
      if (!best || t > best.total) best = { a: ok[i], b: ok[j], use: use, total: t };
    }
    var sum = document.getElementById('summary');
    if (ok.length) {
      var top = ok[0], monthTotal = cats.reduce(function (a, c) { return a + s[c.id]; }, 0);
      sum.innerHTML = '<img src="img/coin.svg" alt="" width="64" height="64"><div><span>あなたの支出（月' + yen(monthTotal) + '円）なら</span>' +
        '<strong>年間 <b>' + yen(top.total) + '</b> ポイント</strong>' +
        '<span>いちばん多いのは <em>' + esc(top.card.name) + '</em>（月あたり約' + yen(Math.round(top.total / 12)) + 'ポイント）</span></div>';
    } else { sum.innerHTML = ''; }

    var pair = document.getElementById('pair');
    if (best && ok.length && best.total > ok[0].total) {
      var by = {}, cardsById = {};
      ok.forEach(function (x) { cardsById[x.card.name] = x.card; });
      cats.forEach(function (c) { if (s[c.id] > 0) (by[best.use[c.id]] = by[best.use[c.id]] || []).push(catLabel[c.id]); });
      pair.innerHTML = '<p class="pair-h"><strong>2枚持ちなら年間 ' + yen(best.total) + ' ポイント</strong>（1枚だけより +' + yen(best.total - ok[0].total) + '）</p><div class="pair-cards">' +
        Object.keys(by).map(function (n) { return '<div class="pair-card">' + face(cardsById[n]) + '<div><strong>' + esc(n) + '</strong><span>' + by[n].join('・') + 'で使う</span></div></div>'; }).join('') + '</div>';
      pair.style.display = '';
    } else {
      pair.style.display = 'none';
    }

    var html = ok.map(function (x, idx) {
      var detail = x.rows.filter(function (r) { return s[r.cat] > 0; }).map(function (r) {
        return '<tr><td>' + esc(catLabel[r.cat]) + '</td><td>' + r.rate + '%</td><td>' + yen(r.pts) + ' pt</td></tr>';
      }).join('');
      return '<div class="res">' +
        '<div class="res-top"><span class="rank">' + (idx + 1) + '</span>' + face(x.card) + '<div class="res-name"><strong>' + esc(x.card.name) + '</strong><span class="meta">' + esc(x.card.point) + '・年会費 ' + esc(x.card.annual_fee) + '</span></div><div class="res-pts">' + yen(x.total) + '<small> pt/年</small></div></div>' +
        '<div class="bar"><i style="width:' + Math.round(x.total / max * 100) + '%"></i></div>' +
        '<details><summary>内訳と注意点</summary><table><tr><th>支出</th><th>還元率</th><th>年間</th></tr>' + detail + '</table><ul>' +
        x.card.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></details>' +
        link(x.card) + '</div>';
    }).join('');
    if (ng.length) html += '<p class="note">40歳以上の方は申し込めないため除外：' + ng.map(function (c) { return esc(c.name); }).join('、') + '</p>';
    document.getElementById('result').innerHTML = html;
  }

  document.querySelectorAll('.tool input').forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
  render();
})();
