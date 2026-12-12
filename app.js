(function () {
  var KEY = 'resident_tax_exemption_checker_v1';
  var IDS = ['fy','grade','dependents','salary','pension','otherIncome','kintoBase','ratePct','otherDeductions','humanDedDiff','kintoLimitOverride','shotokuLimitOverride'];
  var CHK = ['age65','seikatsu','special','otherTaxable'];
  var DEFAULTS = { fy:'FY2027', grade:'1', dependents:'0', salary:'1190000', pension:'0', otherIncome:'0', kintoBase:'5000', ratePct:'10', otherDeductions:'0', humanDedDiff:'50000', kintoLimitOverride:'', shotokuLimitOverride:'', age65:false, seikatsu:false, special:false, otherTaxable:false };
  var $ = function (id) { return document.getElementById(id); };
  var yen = function (n) { return Math.round(n).toLocaleString('ja-JP') + '円'; };
  function read() { var o = {}; IDS.forEach(function (k) { o[k] = $(k).value; }); CHK.forEach(function (k) { o[k] = $(k).checked; }); return o; }
  function write(o) { IDS.forEach(function (k) { $(k).value = o[k] == null ? DEFAULTS[k] : o[k]; }); CHK.forEach(function (k) { $(k).checked = !!o[k]; }); }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function load() { try { var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  var LABEL = { both_exempt: '均等割・所得割とも非課税', kinto_exempt_only: '均等割のみ非課税（所得割は課税）', shotoku_exempt_only: '均等割は課税・所得割は非課税', both_taxed: '均等割・所得割とも課税' };
  var lastText = '';
  function chart(r) {
    var max = Math.max(r.totalIncome, r.kintoLimit, r.shotokuLimit, 1) * 1.1, W = 280;
    var rows = [['合計所得', r.totalIncome, '#1f3a5f'], ['均等割限度', r.kintoLimit, '#1b7a3d'], ['所得割限度', r.shotokuLimit, '#b36b00']];
    var s = '';
    rows.forEach(function (x, i) {
      var y = 12 + i * 44, w = Math.max(1, x[1] / max * W);
      s += '<text x="8" y="' + y + '" font-size="11" fill="#1b2430">' + x[0] + '：' + Math.round(x[1]).toLocaleString('ja-JP') + '円</text>';
      s += '<rect x="8" y="' + (y + 5) + '" width="' + w.toFixed(1) + '" height="16" rx="3" fill="' + x[2] + '"/>';
    });
    $('chart').innerHTML = s;
  }
  function render() {
    var o = read(); save(o);
    var r = Calc.compute(o);
    var cls = r.isExemptHousehold ? 'ok' : 'ng';
    var h = '<p class="v ' + cls + '">' + LABEL[r.level] + '</p>';
    h += '<p>住民税非課税世帯：<b class="' + cls + '">' + (r.isExemptHousehold ? '該当' : '非該当') + '</b></p>';
    h += '<table>' +
      '<tr><td>給与所得</td><td>' + yen(r.salaryIncome) + '</td></tr>' +
      '<tr><td>年金雑所得</td><td>' + yen(r.pensionIncome) + '</td></tr>' +
      '<tr><td>合計所得金額</td><td>' + yen(r.totalIncome) + '</td></tr>' +
      '<tr><td>世帯判定人数</td><td>' + r.N + '人</td></tr>' +
      '<tr><td>均等割 非課税限度額</td><td>' + yen(r.kintoLimit) + '</td></tr>' +
      '<tr><td>所得割 非課税限度額</td><td>' + yen(r.shotokuLimit) + '</td></tr>' +
      '<tr><td>均等割</td><td>' + yen(r.kintoTax) + '</td></tr>' +
      '<tr><td>所得割（概算）</td><td>' + yen(r.shotokuTax) + '</td></tr>' +
      '<tr><td><b>住民税 概算合計</b></td><td><b>' + yen(r.totalTax) + '</b></td></tr></table>';
    if (r.marginToKintoLimit >= 0) h += '<p>均等割非課税ラインまで<b>あと ' + yen(r.marginToKintoLimit) + '</b>（所得ベース）</p>';
    else h += '<p class="warn">均等割非課税ラインを ' + yen(-r.marginToKintoLimit) + ' 超えています。</p>';
    if (r.cliffJump > 0) h += '<div class="warn">1円超え崖：所得があと1,000円増えると住民税概算が ' + yen(r.cliffJump) + ' 増えます（' + yen(r.totalTax) + '→' + yen(r.taxAtPlus1000) + '）。</div>';
    if (o.otherTaxable && r.isKintoExempt) h += '<div class="warn">本人は均等割非課税でも、世帯に課税者がいるため「非課税世帯」には該当しません。</div>';
    h += '<p class="small">非課税世帯でも、給付金・軽減制度の対象可否は自治体ごとに異なります。</p>';
    $('result').innerHTML = h;
    chart(r);
    lastText = '【住民税判定（参考目安・2026年12月時点）】' + LABEL[r.level] + ' / 非課税世帯:' + (r.isExemptHousehold ? '該当' : '非該当') + ' / 合計所得' + yen(r.totalIncome) + ' / 均等割限度' + yen(r.kintoLimit) + ' / 概算住民税' + yen(r.totalTax);
  }
  $('f').addEventListener('input', render); $('f').addEventListener('change', render);
  $('reset').addEventListener('click', function () { write(DEFAULTS); render(); });
  $('copy').addEventListener('click', function () {
    var done = function () { $('copy').textContent = 'コピーしました'; setTimeout(function () { $('copy').textContent = '結果をコピー'; }, 1500); };
    try { navigator.clipboard.writeText(lastText).then(done, function () { fallback(); }); } catch (e) { fallback(); }
    function fallback() { var t = document.createElement('textarea'); t.value = lastText; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(t); done(); }
  });
  var saved = load(); write(saved || DEFAULTS); render();
})();
