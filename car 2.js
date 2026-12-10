(function () {
  var D = window.CAR_DATA;
  function yen(n) { return Math.round(n).toLocaleString('ja-JP'); }
  function num(id, d) { var v = parseFloat(document.getElementById(id).value); return isNaN(v) || v < 0 ? d : v; }
  function val(name) { var el = document.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }

  // 法定費用（年あたり）。type は futsu / kei
  function legal(type, cc, ton, isNew) {
    if (type === 'kei') {
      return {
        tax: isNew ? D.kei_tax.new : D.kei_tax.old,
        weight: D.weight_tax.kei_2y / 2,
        jibai: D.jibai.kei_24m / 2
      };
    }
    var t = find(D.tax.classes, cc), w = find(D.weight_tax.classes, ton);
    return {
      tax: isNew ? t.new : t.old,
      weight: w.half_tons * D.weight_tax.per_half_ton_2y / 2,
      jibai: D.jibai.futsu_24m / 2
    };
  }

  function render() {
    var type = val('car-type'), isNew = val('car-reg') === 'new';
    var cc = document.getElementById('car-cc').value, ton = document.getElementById('car-ton').value;
    document.querySelectorAll('.only-futsu').forEach(function (el) { el.style.display = type === 'kei' ? 'none' : ''; });
    document.getElementById('reg-new').textContent = type === 'kei' ? D.kei_tax.new_label : D.tax.new_label;
    document.getElementById('reg-old').textContent = type === 'kei' ? D.kei_tax.old_label : D.tax.old_label;

    var L = legal(type, cc, ton, isNew);
    var km = num('car-km', 0), eff = Math.max(1, num('car-eff', 1)), gas = num('car-gas', 0);
    var items = [
      { name: 'ガソリン代', v: km / eff * gas, kind: 'you', hint: yen(km) + 'km ÷ ' + eff + 'km/L × ' + yen(gas) + '円' },
      { name: '駐車場代', v: num('car-park', 0) * 12, kind: 'you', hint: '月' + yen(num('car-park', 0)) + '円 × 12か月' },
      { name: '任意保険', v: num('car-ins', 0), kind: 'you', hint: '入力した年額' },
      { name: '車検の整備・手数料', v: num('car-shaken', 0) / 2, kind: 'you', hint: '2年ごとの' + yen(num('car-shaken', 0)) + '円 ÷ 2' },
      { name: 'オイル・タイヤなどの整備', v: num('car-mnt', 0), kind: 'you', hint: '入力した年額' },
      { name: type === 'kei' ? '軽自動車税' : '自動車税', v: L.tax, kind: 'law', hint: '公式の年額' },
      { name: '自動車重量税', v: L.weight, kind: 'law', hint: '車検2年分 ' + yen(L.weight * 2) + '円 ÷ 2' },
      { name: '自賠責保険', v: L.jibai, kind: 'law', hint: '24か月契約 ' + yen(L.jibai * 2) + '円 ÷ 2' }
    ];
    var total = items.reduce(function (s, x) { return s + x.v; }, 0);
    var lawTotal = L.tax + L.weight + L.jibai;

    document.getElementById('car-summary').innerHTML =
      '<img src="img/coin.svg" alt="" width="64" height="64"><div><span>あなたの車の維持費は</span><strong>年間 <b>' + yen(total) + '</b> 円</strong><span>1か月あたり <em>' + yen(total / 12) + '円</em>（車の購入代金・ローンは除く）</span></div>';

    items.sort(function (a, b) { return b.v - a.v; });
    var max = Math.max.apply(null, items.map(function (x) { return x.v; })) || 1;
    document.getElementById('car-result').innerHTML = items.map(function (x) {
      return '<div class="cost"><div class="cost-top"><span class="cost-name">' + x.name +
        ' <small class="pill ' + x.kind + '">' + (x.kind === 'law' ? '法律で決まった額' : 'あなたの入力') + '</small></span>' +
        '<span class="cost-v">' + yen(x.v) + '<small> 円/年</small></span></div>' +
        '<div class="bar"><i class="' + x.kind + '" style="width:' + Math.round(x.v / max * 100) + '%"></i></div>' +
        '<span class="meta">' + x.hint + '</span></div>';
    }).join('');

    // 軽自動車との比較（普通車のときだけ）
    var cmp = document.getElementById('car-compare');
    if (type === 'futsu') {
      var K = legal('kei', cc, ton, true);
      var diff = lawTotal - (K.tax + K.weight + K.jibai);
      cmp.innerHTML = '<h3 class="pair-h">軽自動車にしたら？</h3><p>税金と自賠責だけで比べると、軽自動車（2015年4月以降に初めて検査を受けた車）は<b>年 ' + yen(diff) + '円</b> 少なくなります。ガソリン代や保険料は車種によって変わるので、この差には入れていません。</p>';
    } else {
      cmp.innerHTML = '<h3 class="pair-h">軽自動車の法定費用</h3><p>税金・重量税・自賠責をあわせて<b>年 ' + yen(lawTotal) + '円</b>です。</p>';
    }

    // 見直しやすいところ（自分で決められる費用のうち大きいもの）
    var you = items.filter(function (x) { return x.kind === 'you' && x.v > 0; });
    var tips = { 'ガソリン代': 'ガソリン代をクレジットカードで払うと、ポイントの分だけ実質の負担が下がります。<a href="card.html">クレカ還元シミュレーター</a>で、自分の支出に合うカードを探せます。',
      '任意保険': '任意保険は、同じ補償でも保険会社によって保険料が変わります。満期の前に、いくつかの会社の見積もりを比べるのがおすすめです。',
      '駐車場代': '駐車場代は住む場所でほぼ決まります。近くに安い月極があるか、ときどき調べてみましょう。',
      '車検の整備・手数料': '車検の整備・手数料はお店によって差が出ます。法定費用（税金・自賠責）はどこで受けても同じです。',
      'オイル・タイヤなどの整備': 'タイヤやオイルは、ネット通販で買って持ち込める店を使うと安くなることがあります。' };
    document.getElementById('car-tips').innerHTML = you.slice(0, 2).map(function (x) {
      return '<li><strong>' + x.name + '（年 ' + yen(x.v) + '円）</strong><br>' + tips[x.name] + '</li>';
    }).join('');
  }
  document.querySelectorAll('.tool input, .tool select').forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
  render();
})();
