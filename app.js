{
'use strict';
const YI = window.YI, W = window.WEST, CN = window.CN;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => sleep(reduce ? 0 : ms);

// 真随机（浏览器加密随机数）
function rnd(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// 可复现的随机（同样的输入得到同样的结果）
function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const pad = n => String(n).padStart(2, '0');
function todayStr(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; }
const hasLunar = typeof window.Solar !== 'undefined';
const hasCn = typeof window.cnchar !== 'undefined';
function lunarOf(date) { return hasLunar ? Solar.fromDate(date).getLunar() : null; }
const store = {
  get(k, d) { try { const v = localStorage.getItem('hyl-' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hyl-' + k, JSON.stringify(v)); } catch {} },
};
function askText() { return ($('#askInput').value || '').trim(); }
function cnNum(n) { const d = '〇一二三四五六七八九'; if (n < 10) return d[n]; const t = Math.floor(n / 10), o = n % 10; return (t > 1 ? d[t] : '') + '十' + (o ? d[o] : ''); }
function stars(n) { return '★'.repeat(n) + '☆'.repeat(5 - n); }

// ---------- AI 解读（claude.use("sample")） ----------
let sample = null;
window.claude?.use?.('sample').then(s => { sample = s; $$('.ai-btn').forEach(b => b.classList.toggle('hidden', !s)); $$('#tile-ai, .needs-ai').forEach(t => t.classList.toggle('hidden', !s)); }).catch(() => {});
const MASTER = '你是网页求签游戏「好运来」里的解签师，说话温暖、通俗、有画面感。解读时先讲传统含义，再用心理学视角（如认知、情绪、行动建议）给出具体可行的建议，不制造焦虑，不做绝对预言，不涉及医疗、法律、投资的确定性结论。用简体中文，纯文本，不用 Markdown 标题和星号，分 3 到 4 段，总共 250 到 400 字，最后一句轻轻提醒“仅供娱乐，路在自己脚下”。';
async function aiRead(text, out, btn) {
  if (!sample) return;
  btn.disabled = true; out.classList.remove('hidden'); out.textContent = '解签师正在端详……';
  const q = askText();
  try {
    await sample(`${MASTER}\n\n求问者的问题：${q || '（未说明，请做整体解读）'}\n\n占卜结果如下：\n${text}`, { onText: ({ text }) => { out.textContent = text; }, modelTier: 'default' });
  } catch (e) {
    out.textContent = e?.code === 'not_granted' ? '没有获得使用 AI 的许可，可以先看上面的传统解读。' : e?.code === 'rate_limited' ? 'AI 解签师有点忙，稍后再试。' : '这次没能连上 AI 解签师，稍后再试。';
  }
  btn.disabled = false;
}

// ---------- 结果与记录 ----------
function showResult(box, html, record) {
  box.innerHTML = `<div class="result">${html}<div class="acts"><button class="btn sm ghost copy">复制结果</button><button class="btn sm red ai-btn ${sample ? '' : 'hidden'}">AI 深度解读</button></div><div class="ai-out hidden"></div></div>`;
  const r = box.firstElementChild;
  $('.copy', r).onclick = async e => {
    try { await navigator.clipboard.writeText(`【好运来 · ${record.m}】\n${askText() ? '所问：' + askText() + '\n' : ''}${record.text}\n（仅供娱乐）`); e.target.textContent = '已复制'; }
    catch { e.target.textContent = '复制失败，请长按选择文字'; }
  };
  $('.ai-btn', r).onclick = e => aiRead(`${record.m}\n${record.text}`, $('.ai-out', r), e.target);
  const h = store.get('hist', []);
  h.unshift({ m: record.m, t: Date.now(), q: askText(), text: record.text });
  store.set('hist', h.slice(0, 40));
  if (!reduce) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function lvTag(lv) { const c = /^上|大吉|吉$|^吉|速喜|大安|小吉/.test(lv) ? '' : /中|平|末|留连/.test(lv) ? 'mid' : 'low'; return `<span class="tag ${c}">${esc(lv)}</span>`; }

// ---------- 方法清单 ----------
const METHODS = [
  ['东方术数', '中国传统', [
    ['qiuqian', '签', '好运灵签', '摇签筒、掷筊，求一支签'],
    ['liuyao', '爻', '六爻金钱卦', '三枚铜钱抛六次，纳甲装卦'],
    ['shicao', '蓍', '大衍蓍草', '五十根蓍草推演，古法起卦'],
    ['meihua', '梅', '梅花易数', '以时间、数字或汉字起卦'],
    ['xlr', '掐', '小六壬', '掐指一算，速断吉凶'],
    ['bazi', '命', '八字五行', '生辰四柱、五行强弱、大运'],
    ['huangli', '历', '老黄历', '查任意一天的宜忌冲煞'],
    ['dream', '梦', '周公解梦', '梦见了什么？查一查'],
  ]],
  ['西方占卜', '欧美流行', [
    ['tarot', '塔', '塔罗牌', '78 张牌、6 种牌阵'],
    ['lenormand', '诺', '雷诺曼', '法国 36 张小牌'],
    ['zodiac', '星', '星座运势', '今日运势与星座配对'],
    ['numerology', '数', '生命灵数', '由生日算出你的数字'],
  ]],
  ['世界各地', '其他国家', [
    ['rune', '符', '卢恩符文', '北欧维京人的石头占卜'],
    ['omikuji', '神', '御神签', '日本神社的おみくじ'],
    ['maya', '玛', '玛雅历', '中美洲卓尔金历日符'],
  ]],
  ['热门测试', '玄学里带科学', [
    ['couple', '缘', '情侣姓名配对', '输入两人名字测匹配度'],
    ['mbti', '格', 'MBTI 性格测试', '20 题测出 16 型人格'],
    ['ai', '问', '问 AI 大师', '把心事说给解签师听'],
    ['history', '录', '我的记录', '最近 40 次占卜'],
  ]],
];
function renderGroups() { $('#groups').innerHTML = METHODS.map(g => `<section class="group"><h2>${g[0]}<small>${g[1]}</small></h2><div class="grid">${g[2].map(m => `<a class="tile ${(m[0] === 'ai' || m[2].startsWith('AI ')) && !sample ? 'hidden' : ''} ${m[2].startsWith('AI ') ? 'needs-ai' : ''}" id="tile-${m[0]}" href="#${m[0]}"><i>${m[1]}</i><div><span>${m[2]}</span><em>${m[3]}</em></div></a>`).join('')}</div></section>`).join(''); }

// ---------- 首页黄历 ----------
function renderAlmanac() {
  const d = new Date(), l = lunarOf(d);
  const wk = '日一二三四五六'[d.getDay()];
  if (!l) { $('#almanac').innerHTML = `<div class="day">${d.getDate()}<small>星期${wk}</small></div><div>${d.getFullYear()}年${d.getMonth() + 1}月</div>`; return; }
  $('#almanac').innerHTML = `<div class="day">${d.getDate()}<small>星期${wk}</small></div>
    <div>农历${esc(l.getMonthInChinese())}月${esc(l.getDayInChinese())} · ${esc(l.getYearInGanZhi())}${esc(l.getYearShengXiao())}年 ${esc(l.getMonthInGanZhi())}月 ${esc(l.getDayInGanZhi())}日</div>
    <div class="yi"><b>宜</b>${esc(l.getDayYi().slice(0, 6).join(' '))}</div>
    <div class="ji"><b>忌</b>${esc(l.getDayJi().slice(0, 6).join(' '))}</div>`;
}
renderAlmanac();

// ---------- 视图框架 ----------
const VIEWS = {};
function view(id, title, lead, body, init) { VIEWS[id] = { title, lead, body, init }; }
function openView(id) {
  const v = VIEWS[id];
  if (!v) { $('#home').classList.remove('hidden'); $('#views').innerHTML = ''; $('#back').classList.add('hidden'); $('#barTitle').textContent = '好运来'; return; }
  $('#home').classList.add('hidden');
  $('#back').classList.remove('hidden');
  $('#barTitle').textContent = v.title;
  $('#views').innerHTML = `<section class="view" id="v-${id}"><h2>${v.title}</h2><p class="lead">${v.lead}</p>${v.body}<div class="out"></div></section>`;
  const root = $('#views .view');
  v.init(root, $('.out', root));
  scrollTo(0, 0);
}
function route() { openView(location.hash.slice(1)); }
addEventListener('hashchange', route);
$('#back').onclick = () => { location.hash = ''; };
$('#toHist').onclick = () => { location.hash = 'history'; };
$('#askForm').onsubmit = e => { e.preventDefault(); location.hash = 'qiuqian'; };
$('#tube').onclick = () => { location.hash = 'qiuqian'; };
function askRow() { return `<div class="row" style="margin:6px 0"><label class="f" style="flex:1 1 100%">所问之事（可不填）<input class="askmirror" maxlength="60" value="${esc(askText())}" placeholder="例如：这次面试能过吗？"></label></div>`; }
function bindAsk(root) { const m = $('.askmirror', root); if (m) m.oninput = () => { $('#askInput').value = m.value; }; }
function seg(name, opts, cur) { return `<div class="seg" data-seg="${name}">${opts.map(o => `<button type="button" data-v="${o[0]}" aria-pressed="${o[0] === cur}">${o[1]}</button>`).join('')}</div>`; }
function bindSeg(root, name, cb) { const s = $(`[data-seg="${name}"]`, root); s.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', s).forEach(x => x.setAttribute('aria-pressed', x === b)); cb(b.dataset.v); }; }
function bdInputs(prefix, withTime) {
  const saved = store.get('bd', {});
  return `<label class="f">出生日期<input type="date" id="${prefix}d" value="${esc(saved.d || '1995-06-15')}" min="1901-01-01" max="2099-12-31"></label>${withTime ? `<label class="f">出生时间<input type="time" id="${prefix}t" value="${esc(saved.t || '08:30')}"></label>` : ''}`;
}
function saveBd(d, t) { const s = store.get('bd', {}); if (d) s.d = d; if (t) s.t = t; store.set('bd', s); }

// ---------- 卦象绘制 ----------
function hexHTML(lines, moving = [], cap = '') {
  return `<div><div class="hex">${lines.map((b, i) => `<div class="ln ${b ? 'yang' : 'yin'} ${moving.includes(i) ? 'mv' : ''}">${b ? '<i></i>' : '<i></i><i></i>'}</div>`).join('')}</div><div class="hexcap">${cap}</div></div>`;
}
function hexCap(h, label) { return `${label}<b>${esc(h.title)}</b>第${h.no}卦`; }
// 根据动爻个数选取主要参考（朱熹《易学启蒙》变占规则的简化）
function judgeRule(mv, ben, bian) {
  const n = mv.length;
  if (n === 0) return `无动爻，以本卦卦辞为断：${ben.name}卦“${ben.ci}”`;
  if (n === 6) return ben.no === 1 ? '六爻皆动，乾卦用“见群龙无首，吉”。' : ben.no === 2 ? '六爻皆动，坤卦用“利永贞”。' : `六爻皆动，以变卦卦辞为断：${bian.name}卦“${bian.ci}”`;
  if (n <= 2) return `${n} 个动爻，以本卦动爻为主（第 ${mv.map(i => i + 1).join('、')} 爻），并参看本卦卦辞。`;
  if (n === 3) return '3 个动爻，本卦与变卦卦辞并看，以本卦为体、变卦为用。';
  return `${n} 个动爻，以变卦中不变的爻为参考，重在看变卦：${bian.name}卦“${bian.ci}”`;
}

// 纳甲装卦
const NAJIA = { // 先天数 → [内卦干, 内卦支×3, 外卦干, 外卦支×3]
  1: ['甲', '子寅辰', '壬', '午申戌'], 8: ['乙', '未巳卯', '癸', '丑亥酉'],
  4: ['庚', '子寅辰', '庚', '午申戌'], 5: ['辛', '丑亥酉', '辛', '未巳卯'],
  6: ['戊', '寅辰午', '戊', '申戌子'], 3: ['己', '卯丑亥', '己', '酉未巳'],
  7: ['丙', '辰午申', '丙', '戌子寅'], 2: ['丁', '巳卯丑', '丁', '亥酉未'],
};
const ZHI_X = { 子: '水', 亥: '水', 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 辰: '土', 戌: '土', 丑: '土', 未: '土' };
const GAN_X = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
function palaceOf(lines) {
  // 八宫：本宫、一世…五世、游魂、归魂
  for (let p = 1; p <= 8; p++) {
    const base = YI.GUA8[p].bits.concat(YI.GUA8[p].bits);
    const seq = [];
    let cur = base.slice(); seq.push([cur.slice(), 5, '本宫']);
    for (let k = 0; k < 5; k++) { cur[k] ^= 1; seq.push([cur.slice(), k, ['一世', '二世', '三世', '四世', '五世'][k]]); }
    cur[3] ^= 1; seq.push([cur.slice(), 3, '游魂']);
    const gui = cur.slice(); gui[0] = base[0]; gui[1] = base[1]; gui[2] = base[2]; seq.push([gui, 2, '归魂']);
    for (const [ls, shi, nm] of seq) if (ls.every((b, i) => b === lines[i])) return { p, shi, ying: (shi + 3) % 6, nm };
  }
}
function liuQin(me, other) { const r = YI.rel(me, other); return { 比和: '兄弟', 生: '子孙', 克: '妻财', 被克: '官鬼', 被生: '父母' }[r]; }
const SHEN6 = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];
function shenStart(gan) { return { 甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 3, 庚: 4, 辛: 4, 壬: 5, 癸: 5 }[gan] ?? 0; }
function zhuangGua(lines, moving, date) {
  const h = YI.fromLines(lines);
  const pal = palaceOf(lines);
  const pX = YI.GUA8[pal.p].x;
  const inner = NAJIA[h.lo], outer = NAJIA[h.up];
  const l = lunarOf(date);
  const dayGan = l ? l.getDayGan() : '甲';
  const s0 = shenStart(dayGan);
  const rows = [];
  for (let i = 5; i >= 0; i--) {
    const z = i < 3 ? inner[1][i] : outer[3][i - 3];
    const g = i < 3 ? inner[0] : outer[2];
    rows.push(`<tr><td>${SHEN6[(s0 + i) % 6]}</td><td>${liuQin(pX, ZHI_X[z])}</td><td>${g}${z}${ZHI_X[z]}</td><td>${lines[i] ? '▅▅▅' : '▅ ▅'}${moving.includes(i) ? (lines[i] ? ' ○' : ' ×') : ''}</td><td>${i === pal.shi ? '世' : i === pal.ying ? '应' : ''}</td></tr>`);
  }
  const info = l ? `${l.getMonthInGanZhi()}月 ${l.getDayInGanZhi()}日 · 旬空 ${l.getDayXunKong()}` : '';
  return `<p class="note">${esc(YI.GUA8[pal.p].n)}宫${pal.nm}卦（宫属${pX}） ${esc(info)}</p><div class="scroll"><table class="zg"><tr><th>六神</th><th>六亲</th><th>纳甲</th><th>卦爻</th><th>世应</th></tr>${rows.join('')}</table></div>`;
}
function hexResult(lines, moving, method, extra = '') {
  const ben = YI.fromLines(lines);
  const bl = lines.map((b, i) => moving.includes(i) ? 1 - b : b);
  const bian = YI.fromLines(bl);
  const hu = YI.fromLines([lines[1], lines[2], lines[3], lines[2], lines[3], lines[4]]);
  const html = `<h3>${esc(ben.title)}</h3>${lvTag(YI.LV[ben.lv])}${moving.length ? `<span class="tag mid">变 ${esc(bian.title)}</span>` : ''}
    <div class="hexes">${hexHTML(lines, moving, hexCap(ben, '本卦'))}${hexHTML(hu.up ? YI.linesOf(hu) : [], [], hexCap(hu, '互卦'))}${moving.length ? hexHTML(bl, [], hexCap(bian, '变卦')) : ''}</div>
    <dl class="kv"><dt>卦辞</dt><dd>${esc(ben.ci)}</dd><dt>白话</dt><dd>${esc(ben.bh)}</dd>${moving.length ? `<dt>变卦</dt><dd>${esc(bian.name)}：${esc(bian.bh)}</dd>` : ''}<dt>断法</dt><dd>${esc(judgeRule(moving, ben, bian))}</dd></dl>
    ${extra}`;
  const text = `${method}：本卦 ${ben.title}（第${ben.no}卦，${YI.LV[ben.lv]}）${moving.length ? `，动爻第${moving.map(i => i + 1).join('、')}爻，变卦 ${bian.title}` : '，无动爻'}。卦辞：${ben.ci} 白话：${ben.bh}${moving.length ? ` 变卦：${bian.bh}` : ''}`;
  return { html, text };
}

// ================= 好运灵签 =================
const JIAO_SVG = up => `<svg viewBox="0 0 64 64"><path d="M8 40 Q32 ${up ? 4 : 14} 56 40 Q32 ${up ? 30 : 52} 8 40Z" fill="${up ? '#c8321f' : '#7d120d'}" stroke="#4a0a05" stroke-width="2"/>${up ? '' : '<path d="M14 40 Q32 48 50 40" stroke="#e7b54a" stroke-width="2" fill="none"/>'}</svg>`;
view('qiuqian', '好运灵签', '静心默念所求之事，摇动签筒，掉出的签还要掷筊问一问：圣杯（一正一反）才算数。', `${askRow()}
  <div class="stage"><svg class="tube" id="qtube" viewBox="0 0 220 260" style="width:180px">${$('#tube').innerHTML}</svg>
  <div id="qstick" style="min-height:10px"></div><div class="jiao" id="qjiao"></div><p id="qmsg" class="note">点签筒或下面的按钮开始</p>
  <div class="row"><button class="btn red" id="qgo">摇签</button><button class="btn ghost sm hidden" id="qjb">掷筊</button><button class="btn ghost sm hidden" id="qmotion">开启摇一摇</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    let num = 0, tries = 0, busy = false;
    const go = async () => {
      if (busy) return; busy = true; out.innerHTML = ''; $('#qjiao').innerHTML = ''; $('#qjb').classList.add('hidden');
      $('#qstick').innerHTML = ''; $('#qmsg').textContent = '沙沙沙……';
      const t = $('#qtube'); t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
      await wait(1700); t.classList.remove('shake');
      num = rnd(CN.QIAN.length); tries = 0;
      $('#qstick').innerHTML = `<span class="stick">第${cnNum(num + 1)}签</span>`;
      $('#qmsg').textContent = '签已落下，掷筊请示是否就是这一支。';
      $('#qjb').classList.remove('hidden'); busy = false;
    };
    const jiao = async () => {
      if (busy) return; busy = true;
      const a = rnd(2), b = rnd(2); tries++;
      $('#qjiao').innerHTML = `<span class="toss">${JIAO_SVG(a)}</span><span class="toss">${JIAO_SVG(b)}</span>`;
      await wait(850);
      if (a !== b) {
        $('#qmsg').textContent = '圣杯！神明应允，请看签文。'; $('#qjb').classList.add('hidden');
        const q = CN.QIAN[num];
        const html = `<h3>第 ${num + 1} 签 · ${esc(q[1])}</h3>${lvTag(q[0])}<span class="tag mid">掷筊 ${tries} 次得圣杯</span><div class="poem">${esc(q[2])}</div><dl class="kv"><dt>解曰</dt><dd>${esc(q[3])}</dd></dl>`;
        showResult(out, html, { m: '好运灵签', text: `第${num + 1}签 ${q[1]}（${q[0]}）\n${q[2]}\n解曰：${q[3]}` });
      } else {
        const kind = a ? '笑杯（两正）：神明笑而不答' : '阴杯（两反）：神明未允';
        $('#qmsg').textContent = tries >= 3 ? `${kind}。连续三次未得圣杯，请重新摇签。` : `${kind}，再掷一次。`;
        if (tries >= 3) { $('#qjb').classList.add('hidden'); $('#qstick').innerHTML = ''; }
      }
      busy = false;
    };
    $('#qgo').onclick = go; $('#qtube').onclick = go; $('#qjb').onclick = jiao;
    // 摇一摇（motion 能力；在不支持的地方自动隐藏）
    const mb = $('#qmotion');
    if ('DeviceMotionEvent' in window && !store.get('nomotion', false)) mb.classList.remove('hidden');
    mb.onclick = async () => {
      try { if (typeof DeviceMotionEvent.requestPermission === 'function') await DeviceMotionEvent.requestPermission(); } catch {}
      let got = false, last = 0;
      const on = e => { got = true; const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return; const f = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0); if (f > 32 && Date.now() - last > 2500 && !busy) { last = Date.now(); go(); } };
      addEventListener('devicemotion', on);
      mb.textContent = '摇动手机试试';
      await sleep(1200);
      if (!got) { removeEventListener('devicemotion', on); mb.classList.add('hidden'); store.set('nomotion', true); $('#qmsg').textContent = '这里用不了摇一摇，点签筒也一样灵。'; }
    };
  });

// ================= 六爻金钱卦 =================
view('liuyao', '六爻金钱卦', '手握三枚铜钱，心想所问之事，连抛六次。两字一背为少阳，两背一字为少阴，三背老阳、三字老阴会变爻。抛完自动纳甲装卦。', `${askRow()}
  <div class="stage"><div class="coins" id="lcoins">${'<div class="coin"><span>字</span></div>'.repeat(3)}</div>
  <div class="hexes"><div class="hex" id="lhex"></div></div><p class="note" id="lmsg">第 1 爻（初爻）</p>
  <div class="row"><button class="btn red" id="lgo">抛铜钱</button><button class="btn ghost sm" id="lauto">一键六次</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    let lines = [], mv = [], busy = false;
    const toss = async () => {
      if (busy) return; busy = true;
      if (lines.length === 6) { lines = []; mv = []; $('#lhex').innerHTML = ''; out.innerHTML = ''; }
      const faces = [0, 0, 0].map(() => rnd(2)); // 1 = 背
      $$('#lcoins .coin').forEach((c, i) => { c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); setTimeout(() => { c.firstElementChild.textContent = faces[i] ? '背' : '字'; }, reduce ? 0 : 450); });
      await wait(950);
      const sum = faces.reduce((s, f) => s + (f ? 3 : 2), 0); // 6 老阴 7 少阳 8 少阴 9 老阳
      const yang = sum % 2 === 1 ? 1 : 0;
      if (sum === 6 || sum === 9) mv.push(lines.length);
      lines.push(yang);
      const name = { 6: '老阴（变）', 7: '少阳', 8: '少阴', 9: '老阳（变）' }[sum];
      $('#lhex').insertAdjacentHTML('beforeend', `<div class="ln new ${yang ? 'yang' : 'yin'} ${sum === 6 || sum === 9 ? 'mv' : ''}">${yang ? '<i></i>' : '<i></i><i></i>'}</div>`);
      $('#lmsg').textContent = lines.length < 6 ? `第 ${lines.length} 爻：${name}。接着抛第 ${lines.length + 1} 爻` : `第 6 爻：${name}。卦成！`;
      if (lines.length === 6) {
        const r = hexResult(lines, mv, '六爻金钱卦', zhuangGua(lines, mv, new Date()));
        showResult(out, r.html, { m: '六爻金钱卦', text: r.text });
        $('#lgo').textContent = '重新起卦';
      }
      busy = false;
    };
    $('#lgo').onclick = toss;
    $('#lauto').onclick = async () => { if (lines.length === 6) await toss(); while (lines.length < 6) { await toss(); await wait(150); } };
  });

// ================= 大衍蓍草 =================
view('shicao', '大衍蓍草', '“大衍之数五十，其用四十有九。”每一爻经过分二、挂一、揲四、归奇三变，十八变成一卦。这里按古法真实推演每一步的余数。', `${askRow()}
  <div class="stage"><div class="stalks" id="sstalk"></div><p class="note" id="smsg">取五十根蓍草，置一不用</p>
  <div class="hexes"><div class="hex" id="shex"></div></div>
  <div class="row"><button class="btn red" id="sgo">开始推演</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    const draw = (a, b) => { $('#sstalk').innerHTML = Array.from({ length: a + b }, (_, i) => `<i style="transform:translateX(${i < a ? -8 : 8}px)"></i>`).join(''); };
    draw(49, 0);
    let busy = false;
    $('#sgo').onclick = async () => {
      if (busy) return; busy = true; out.innerHTML = ''; $('#shex').innerHTML = '';
      const lines = [], mv = [];
      for (let y = 0; y < 6; y++) {
        let n = 49;
        for (let c = 0; c < 3; c++) {
          const left = 1 + rnd(n - 1), right = n - left; // 分二
          draw(left, right);
          const r = right - 1; // 挂一
          const a = left % 4 || 4, b = r % 4 || 4; // 揲四归奇
          n -= (1 + a + b);
          $('#smsg').textContent = `第 ${y + 1} 爻 · 第 ${c + 1} 变：分为 ${left} 与 ${right}，挂一，余 ${a} 与 ${b}，剩 ${n} 根`;
          await wait(380);
        }
        const v = n / 4; // 6 7 8 9
        const yang = v % 2 === 1 ? 1 : 0;
        if (v === 6 || v === 9) mv.push(y);
        lines.push(yang);
        $('#shex').insertAdjacentHTML('beforeend', `<div class="ln new ${yang ? 'yang' : 'yin'} ${v === 6 || v === 9 ? 'mv' : ''}">${yang ? '<i></i>' : '<i></i><i></i>'}</div>`);
      }
      draw(49, 0);
      $('#smsg').textContent = '十八变已毕，卦成。';
      const r = hexResult(lines, mv, '大衍蓍草', zhuangGua(lines, mv, new Date()) + '<p class="note">蓍草法里老阴出现的概率是 1/16、老阳 3/16，与铜钱法（各 1/8）不同，所以古人认为它更“慎重”。</p>');
      showResult(out, r.html, { m: '大衍蓍草', text: r.text });
      busy = false;
    };
  });

// ================= 梅花易数 =================
view('meihua', '梅花易数', '邵雍所传的心易。可按当下时辰起卦，也可报两个数字，或写一句话按笔画起卦。先天数：乾一、兑二、离三、震四、巽五、坎六、艮七、坤八。', `${askRow()}
  ${seg('mm', [['time', '时间起卦'], ['num', '数字起卦'], ['word', '汉字起卦']], 'time')}
  <div class="stage"><div id="mform"></div><div class="row" style="margin-top:10px"><button class="btn red" id="mgo">起卦</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    let mode = 'time';
    const forms = {
      time: '<p class="note">用此刻的农历年支、月、日、时辰数起卦（上卦 = 年+月+日，下卦 = 再加时辰，动爻 = 总数除以 6 的余数）。</p>',
      num: '<div class="row"><label class="f">第一个数<input id="mn1" type="number" inputmode="numeric" value="' + (rnd(98) + 1) + '"></label><label class="f">第二个数<input id="mn2" type="number" inputmode="numeric" value="' + (rnd(98) + 1) + '"></label></div><p class="note">想到哪个数就写哪个，第一个定上卦，第二个定下卦。</p>',
      word: '<div class="row"><label class="f" style="flex-basis:100%">写一句话或几个字<input id="mw" maxlength="30" value="' + esc(askText() || '好运来') + '"></label></div><p class="note">前一半字的笔画定上卦，后一半定下卦（按简体笔画）。</p>',
    };
    const render = () => { $('#mform').innerHTML = forms[mode]; };
    render(); bindSeg(root, 'mm', v => { mode = v; render(); });
    $('#mgo').onclick = () => {
      let a, b, how;
      const now = new Date(), l = lunarOf(now);
      if (mode === 'time') {
        if (!l) { out.innerHTML = '<p class="note">农历组件没有加载成功，请换数字起卦。</p>'; return; }
        const yz = CN.ZHI.indexOf(l.getYearZhi()) + 1, m = Math.abs(l.getMonth()), d = l.getDay(), h = l.getTimeZhiIndex() + 1;
        a = yz + m + d; b = a + h; how = `${l.getYearZhi()}年(${yz}) + ${m}月 + ${d}日 = ${a}；再加${l.getTimeZhi()}时(${h}) = ${b}`;
      } else if (mode === 'num') {
        const n1 = Math.abs(parseInt($('#mn1').value, 10) || 1), n2 = Math.abs(parseInt($('#mn2').value, 10) || 1);
        a = n1; b = n1 + n2; how = `上数 ${n1}，下数 ${n2}，合计 ${b}`;
      } else {
        const w = [...($('#mw').value || '好运来').replace(/\s/g, '')];
        const sk = w.map(c => hasCn ? (cnchar.stroke(c) || c.charCodeAt(0) % 9 + 1) : c.charCodeAt(0) % 20 + 1);
        const half = Math.max(1, Math.floor(w.length / 2));
        a = sk.slice(0, half).reduce((s, x) => s + x, 0);
        const lowSum = w.length === 1 ? (l ? l.getTimeZhiIndex() + 1 : 1) : sk.slice(half).reduce((s, x) => s + x, 0);
        b = a + lowSum;
        how = w.map((c, i) => `${c}${sk[i]}画`).join(' ') + `；上数 ${a}，下数 ${lowSum}${w.length === 1 ? '（单字取时辰数）' : ''}，合计 ${b}`;
      }
      // a 定上卦，b 为总数；下卦 = (b - a)，时间起卦与汉字起卦的下卦按总数取
      const upG = a % 8 || 8;
      const loG = mode === 'time' ? (b % 8 || 8) : ((b - a) % 8 || 8);
      const moveLine = (b % 6) || 6;
      const h = YI.get(upG, loG);
      const lines = YI.linesOf(h);
      const mvIdx = moveLine - 1;
      // 体用：动爻所在为用卦
      const yongUp = mvIdx >= 3;
      const ti = yongUp ? loG : upG, yong = yongUp ? upG : loG;
      const tiX = YI.GUA8[ti].x, yongX = YI.GUA8[yong].x;
      const rr = YI.rel(yongX, tiX);
      const verdict = { 生: ['用生体', '大吉：外界助力，事情顺遂，有意外收获。', '上上'], 比和: ['体用比和', '吉：内外同心，所谋可成。', '上'], 被克: ['体克用', '吉：主动权在你，努力可得。', '上'], 被生: ['体生用', '小耗：要付出、要破费，事成但辛苦。', '中平'], 克: ['用克体', '凶：外部阻力大，宜缓宜守，别硬碰。', '下'] }[rr];
      const bl = lines.map((x, i) => i === mvIdx ? 1 - x : x), bian = YI.fromLines(bl);
      const bianYong = yongUp ? bian.up : bian.lo;
      const r2 = YI.rel(YI.GUA8[bianYong].x, tiX);
      const end = { 生: '结局得助，越来越好', 比和: '结局平顺', 被克: '结局可控', 被生: '结局有所耗费', 克: '结局需提防变数' }[r2];
      const extra = `<dl class="kv"><dt>起卦</dt><dd>${esc(how)}；上卦 ${YI.GUA8[upG].n}(${upG})，下卦 ${YI.GUA8[loG].n}(${loG})，动爻第 ${moveLine} 爻</dd>
        <dt>体用</dt><dd>体卦 ${YI.GUA8[ti].n}（${tiX}），用卦 ${YI.GUA8[yong].n}（${yongX}）→ <b>${verdict[0]}</b>，${verdict[1]}</dd>
        <dt>结局</dt><dd>变卦之用 ${YI.GUA8[bianYong].n}（${YI.GUA8[bianYong].x}）对体：${end}。</dd></dl>`;
      const r = hexResult(lines, [mvIdx], '梅花易数', extra);
      showResult(out, r.html.replace('</h3>', `</h3>${lvTag(verdict[2])}`), { m: '梅花易数', text: `${r.text}。${verdict[0]}，${verdict[1]}${end}。` });
    };
  });

// ================= 小六壬 =================
view('xlr', '小六壬', '诸葛亮马前课。从“大安”起，按农历月、日、时辰在掌中六宫依次数过去，落在哪一宫就是答案。也可以自己报三个数。', `${askRow()}
  ${seg('xm', [['now', '按此刻'], ['num', '报三个数']], 'now')}
  <div class="stage"><div id="xform"></div><div class="palm" id="xpalm">${[0, 1, 2, 5, 4, 3].map(i => `<div data-i="${i}">${CN.XLR[i].n}</div>`).join('')}</div>
  <p class="note" id="xmsg"></p><div class="row"><button class="btn red" id="xgo">掐指一算</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    let mode = 'now';
    const forms = { now: '', num: `<div class="row">${[1, 2, 3].map(i => `<label class="f">第${i}个数<input id="xn${i}" type="number" inputmode="numeric" value="${rnd(30) + 1}"></label>`).join('')}</div>` };
    const render = () => { $('#xform').innerHTML = forms[mode]; };
    render(); bindSeg(root, 'xm', v => { mode = v; render(); });
    let busy = false;
    $('#xgo').onclick = async () => {
      if (busy) return; busy = true; out.innerHTML = '';
      let nums, how;
      if (mode === 'now') {
        const l = lunarOf(new Date());
        if (!l) { busy = false; return; }
        nums = [Math.abs(l.getMonth()), l.getDay(), l.getTimeZhiIndex() + 1];
        how = `农历${l.getMonthInChinese()}月(${nums[0]}) · ${l.getDayInChinese()}(${nums[1]}) · ${l.getTimeZhi()}时(${nums[2]})`;
      } else { nums = [1, 2, 3].map(i => Math.max(1, parseInt($('#xn' + i).value, 10) || 1)); how = nums.join('、'); }
      let pos = 0;
      const cells = $$('#xpalm div');
      const light = i => cells.forEach(c => c.classList.toggle('on', +c.dataset.i === i));
      const steps = [];
      pos = (nums[0] - 1) % 6; steps.push(pos);
      pos = (pos + nums[1] - 1) % 6; steps.push(pos);
      pos = (pos + nums[2] - 1) % 6; steps.push(pos);
      const labels = ['月', '日', '时'];
      for (let k = 0; k < 3; k++) { light(steps[k]); $('#xmsg').textContent = `数${labels[k]}：落在 ${CN.XLR[steps[k]].n}`; await wait(650); }
      const x = CN.XLR[pos];
      showResult(out, `<h3>${x.n}</h3>${lvTag(x.lv === '吉' ? x.n : x.lv === '平' ? '留连' : '凶')}<span class="tag mid">五行属${x.x}</span><dl class="kv"><dt>起数</dt><dd>${esc(how)}</dd><dt>断语</dt><dd>${esc(x.d)}</dd></dl>`, { m: '小六壬', text: `${x.n}（${x.lv}）：${x.d}` });
      busy = false;
    };
  });

// ================= 八字五行 =================
view('bazi', '八字五行', '由出生的年、月、日、时排出四柱八字，统计五行，看日主强弱，再排出大运。节气按真实交节时刻计算。', `
  <div class="stage"><div class="row">${bdInputs('b', true)}<label class="f">性别<select id="bg"><option value="1">男</option><option value="0">女</option></select></label></div>
  <div class="row" style="margin-top:10px"><button class="btn red" id="bgo">排八字</button></div></div>`,
  (root, out) => {
    $('#bgo').onclick = () => {
      if (!hasLunar) { out.innerHTML = '<p class="note">农历组件没有加载成功。</p>'; return; }
      const dv = $('#bd').value, tv = $('#bt').value || '12:00';
      if (!dv) return; saveBd(dv, tv);
      const { y, m, d } = parseDate(dv); const [hh, mi] = tv.split(':').map(Number);
      const l = Solar.fromYmdHms(y, m, d, hh, mi, 0).getLunar(), e = l.getEightChar();
      const pil = [['年柱', e.getYear(), e.getYearWuXing(), e.getYearNaYin(), e.getYearShiShenGan()], ['月柱', e.getMonth(), e.getMonthWuXing(), e.getMonthNaYin(), e.getMonthShiShenGan()], ['日柱', e.getDay(), e.getDayWuXing(), e.getDayNaYin(), '日主'], ['时柱', e.getTime(), e.getTimeWuXing(), e.getTimeNaYin(), e.getTimeShiShenGan()]];
      const cnt = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
      pil.forEach(p => [...p[2]].forEach(x => cnt[x] += 1));
      // 藏干按 0.5 计
      [e.getYearHideGan(), e.getMonthHideGan(), e.getDayHideGan(), e.getTimeHideGan()].forEach(a => a.forEach(g => cnt[GAN_X[g]] += 0.5));
      const me = GAN_X[e.getDayGan()];
      const shengMe = Object.keys(YI.SHENG).find(k => YI.SHENG[k] === me);
      const support = cnt[me] + cnt[shengMe], total = Object.values(cnt).reduce((s, x) => s + x, 0);
      const strong = support >= total / 2;
      const keMe = Object.keys(YI.KE).find(k => YI.KE[k] === me);
      const xi = strong ? [YI.SHENG[me], YI.KE[me], keMe] : [shengMe, me];
      const max = Math.max(...Object.values(cnt));
      const miss = Object.keys(cnt).filter(k => cnt[k] === 0);
      const yun = e.getYun(+$('#bg').value);
      const dy = yun.getDaYun().slice(1, 9).map(x => `${x.getGanZhi()}（${x.getStartAge()}岁）`).join(' · ');
      const ME = { 木: '像一棵树，仁厚、有生长力，喜欢向上发展', 火: '像一团火，热情、外向、有感染力', 土: '像大地，稳重、可靠、包容', 金: '像金属，果断、讲原则、重义气', 水: '像流水，聪明、灵活、善于变通' };
      const html = `<h3>${esc(e.getYear())} ${esc(e.getMonth())} ${esc(e.getDay())} ${esc(e.getTime())}</h3><span class="tag">日主 ${esc(e.getDayGan())}${me}</span><span class="tag mid">${strong ? '身强（简易判断）' : '身弱（简易判断）'}</span><span class="tag low">属${esc(l.getYearShengXiao())}</span>
        <div class="scroll"><table class="zg"><tr><th></th>${pil.map(p => `<th>${p[0]}</th>`).join('')}</tr><tr><th>干支</th>${pil.map(p => `<td><b>${esc(p[1])}</b></td>`).join('')}</tr><tr><th>五行</th>${pil.map(p => `<td>${esc(p[2])}</td>`).join('')}</tr><tr><th>十神</th>${pil.map(p => `<td>${esc(p[4])}</td>`).join('')}</tr><tr><th>纳音</th>${pil.map(p => `<td>${esc(p[3])}</td>`).join('')}</tr></table></div>
        <div class="bars">${Object.keys(cnt).map(k => `<div><span>${k} ${cnt[k]}</span><s><i style="width:${(cnt[k] / max) * 100}%"></i></s><span>${Math.round(cnt[k] / total * 100)}%</span></div>`).join('')}</div>
        <dl class="kv"><dt>农历</dt><dd>${esc(l.toString())} ${esc(l.getTimeZhi())}时</dd><dt>日主</dt><dd>${esc(e.getDayGan())}${me}：${ME[me]}。</dd><dt>喜用参考</dt><dd>${xi.join('、')}${miss.length ? `；八字中缺${miss.join('、')}` : ''}</dd><dt>大运</dt><dd>${esc(dy)}（${yun.getStartYear()}年${yun.getStartMonth()}个月起运）</dd></dl>
        <p class="note">五行按天干地支各 1 分、地支藏干各 0.5 分统计；身强身弱只看同类与生扶的占比，正式命理还要看月令、通根、合化，这里只作趣味参考。</p>`;
      showResult(out, html, { m: '八字五行', text: `八字：${e.getYear()} ${e.getMonth()} ${e.getDay()} ${e.getTime()}，日主${e.getDayGan()}${me}，${strong ? '身强' : '身弱'}，五行 ${Object.entries(cnt).map(([k, v]) => k + v).join(' ')}，喜用参考${xi.join('、')}。大运：${dy}` });
    };
  });

// ================= 老黄历 =================
view('huangli', '老黄历', '查一查某天适合做什么。宜忌依据传统建除十二神与神煞推算。', `
  <div class="stage"><div class="row"><label class="f">日期<input type="date" id="hd" value="${todayStr()}"></label></div><div class="row" style="margin-top:10px"><button class="btn red" id="hgo">查黄历</button></div></div>`,
  (root, out) => {
    const go = () => {
      if (!hasLunar) return;
      const { y, m, d } = parseDate($('#hd').value || todayStr());
      const l = Solar.fromYmd(y, m, d).getLunar();
      const yi = l.getDayYi(), ji = l.getDayJi();
      const html = `<h3>${y}年${m}月${d}日</h3><span class="tag">农历${esc(l.getMonthInChinese())}月${esc(l.getDayInChinese())}</span><span class="tag mid">${esc(l.getYearInGanZhi())}年 ${esc(l.getMonthInGanZhi())}月 ${esc(l.getDayInGanZhi())}日</span>
        <dl class="kv"><dt>宜</dt><dd>${esc(yi.join('、'))}</dd><dt>忌</dt><dd>${esc(ji.join('、'))}</dd><dt>建除</dt><dd>${esc(l.getZhiXing())}日</dd><dt>冲煞</dt><dd>冲${esc(l.getDayChongDesc())} · 煞${esc(l.getDaySha())}</dd><dt>彭祖百忌</dt><dd>${esc(l.getPengZuGan())}；${esc(l.getPengZuZhi())}</dd><dt>吉神方位</dt><dd>喜神${esc(l.getDayPositionXiDesc())} · 财神${esc(l.getDayPositionCaiDesc())} · 福神${esc(l.getDayPositionFuDesc())}</dd><dt>节气</dt><dd>${esc(l.getJieQi() || ('下一个：' + l.getNextJieQi().getName()))}</dd></dl>`;
      showResult(out, html, { m: '老黄历', text: `${y}-${m}-${d} 农历${l.getMonthInChinese()}月${l.getDayInChinese()}，宜：${yi.join('、')}；忌：${ji.join('、')}；冲${l.getDayChongDesc()}，财神${l.getDayPositionCaiDesc()}` });
    };
    $('#hgo').onclick = go; go();
  });

// ================= 周公解梦 =================
view('dream', '周公解梦', '输入梦里出现的东西，比如“蛇”“掉牙”“考试”。每条都写了民间说法和心理学角度。', `
  <div class="stage"><div class="row"><label class="f" style="flex-basis:100%">梦见了什么<input id="dq" maxlength="40" placeholder="例如：梦见掉牙"></label></div><div class="row" style="margin-top:10px"><button class="btn red" id="dgo">解梦</button></div>
  <p class="note">热门：${CN.DREAM.slice(0, 12).map(x => x[0]).join(' · ')}</p></div>`,
  (root, out) => {
    $('#dgo').onclick = () => {
      const q = ($('#dq').value || '').trim(); if (!q) return;
      const hits = CN.DREAM.filter(x => q.includes(x[0]) || x[0].includes(q.replace(/梦见|梦到|梦/g, '')));
      const html = hits.length
        ? `<h3>梦见${esc(hits.map(x => x[0]).join('、'))}</h3><dl class="kv">${hits.map(x => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl><p class="note">心理学上，梦多是大脑在睡眠中整理记忆和情绪（例如“情绪调节”与“记忆巩固”的假说），梦的内容常和白天的担心有关。</p>`
        : `<h3>没查到“${esc(q)}”</h3><p>换个关键词试试，比如梦里最显眼的东西。${sample ? '也可以点“AI 深度解读”，让解签师帮你解。' : ''}</p>`;
      showResult(out, html, { m: '周公解梦', text: hits.length ? hits.map(x => `梦见${x[0]}：${x[1]}`).join('\n') : `梦境：${q}` });
    };
  });

// ================= 塔罗牌 =================
const SUIT_SVG = [
  '<path d="M28 8 L32 8 L33 50 L27 50Z" fill="#8a5a24"/><path d="M30 6 l4 6 -4 2 -4 -2z" fill="#3f8f3a"/><path d="M26 20 l-6 -3 M34 28 l6 -3 M26 36 l-6 -3" stroke="#3f8f3a" stroke-width="3"/>',
  '<path d="M16 12 h28 q0 22 -14 24 q-14 -2 -14 -24z" fill="#d1a23a" stroke="#8a5a24" stroke-width="2"/><rect x="28" y="36" width="4" height="10" fill="#8a5a24"/><rect x="20" y="46" width="20" height="4" rx="2" fill="#8a5a24"/>',
  '<path d="M30 4 L34 40 L26 40Z" fill="#9aa6b2" stroke="#4a5560"/><rect x="18" y="40" width="24" height="4" fill="#8a5a24"/><rect x="28" y="44" width="4" height="10" fill="#8a5a24"/>',
  '<circle cx="30" cy="30" r="20" fill="#e7b54a" stroke="#8a5a24" stroke-width="2"/><path d="M30 14 L34 26 L46 26 L36 33 L40 45 L30 38 L20 45 L24 33 L14 26 L26 26Z" fill="none" stroke="#8a5a24" stroke-width="2"/>',
];
const MAJOR_SVG = i => {
  const k = i % 6;
  return ['<circle cx="30" cy="30" r="14" fill="#e7b54a"/><g stroke="#e7b54a" stroke-width="3">' + [0, 45, 90, 135].map(a => `<line x1="30" y1="4" x2="30" y2="12" transform="rotate(${a} 30 30)"/><line x1="30" y1="48" x2="30" y2="56" transform="rotate(${a} 30 30)"/>`).join('') + '</g>',
    '<path d="M38 8 a22 22 0 1 0 0 44 a17 17 0 1 1 0 -44z" fill="#6c7fb0"/>',
    '<path d="M30 6 L36 24 L54 24 L40 34 L46 52 L30 41 L14 52 L20 34 L6 24 L24 24Z" fill="#e7b54a" stroke="#8a5a24"/>',
    '<path d="M10 50 L30 10 L50 50Z" fill="none" stroke="#b4231b" stroke-width="4"/><circle cx="30" cy="36" r="6" fill="#b4231b"/>',
    '<circle cx="30" cy="30" r="20" fill="none" stroke="#3f8f3a" stroke-width="4"/><path d="M30 10 V50 M10 30 H50" stroke="#3f8f3a" stroke-width="3"/>',
    '<path d="M30 8 C46 20 46 40 30 52 C14 40 14 20 30 8z" fill="#b4231b"/><circle cx="30" cy="30" r="6" fill="#fff3d6"/>'][k];
};
const ROMAN = n => { const r = [['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]]; let s = ''; for (const [c, v] of r) while (n >= v) { s += c; n -= v; } return s || '0'; };
function cardFace(c) {
  const art = c.major ? MAJOR_SVG(c.id) : SUIT_SVG[c.suit];
  return `<small>${c.major ? ROMAN(c.num) : (c.rank < 10 ? c.rank + 1 : W.SUITS[c.suit].n)}</small><svg viewBox="0 0 60 60">${art}</svg><b>${esc(c.name)}</b>`;
}
function cardHTML(c, rev, open) { return `<button class="card ${rev ? 'rev' : ''} ${open ? 'open' : ''}" type="button" aria-label="${open ? esc(c.name) : '牌背'}"><div class="in"><div class="bk"></div><div class="fc">${cardFace(c)}</div></div></button>`; }
view('tarot', '塔罗牌', '选择牌阵，心里想着问题洗牌，然后凭直觉从扇形牌中抽牌。逆位代表能量受阻或需要反思。', `${askRow()}
  ${seg('ts', W.SPREADS.map(s => [s.id, s.n]), 'three')}
  <div class="stage"><p class="note" id="tmsg">先洗牌</p><div class="fan" id="tfan"></div><div class="spread" id="tspread"></div>
  <div class="row"><button class="btn red" id="tshuf">洗牌</button><button class="btn ghost sm hidden" id="tauto">帮我抽</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    let sp = W.SPREADS[2], deck = [], drawn = [], ready = false;
    const reset = () => {
      drawn = []; ready = false; out.innerHTML = ''; $('#tspread').innerHTML = ''; $('#tauto').classList.add('hidden');
      $('#tfan').innerHTML = Array.from({ length: 22 }, (_, i) => cardHTML(W.TAROT[0], false, false).replace('class="card', `style="--d:${(i % 2 ? 1 : -1) * (10 + i)}" class="card`)).join('');
      $('#tmsg').textContent = `「${sp.n}」需要抽 ${sp.pos.length} 张，先洗牌`;
    };
    bindSeg(root, 'ts', v => { sp = W.SPREADS.find(s => s.id === v); reset(); });
    reset();
    const pick = async () => {
      if (!ready || drawn.length >= sp.pos.length) return;
      const c = deck.pop(), rev = rnd(2) === 1;
      drawn.push([c, rev]);
      const i = drawn.length - 1;
      $('#tspread').insertAdjacentHTML('beforeend', `<figure>${cardHTML(c, rev, false)}<figcaption>${esc(sp.pos[i])}</figcaption></figure>`);
      const el = $('#tspread figure:last-child .card');
      await wait(60); el.classList.add('open');
      const f = $$('#tfan .card'); f[f.length - 1]?.remove();
      $('#tmsg').textContent = drawn.length < sp.pos.length ? `已抽 ${drawn.length} / ${sp.pos.length}，继续凭直觉抽` : '牌已抽齐';
      if (drawn.length === sp.pos.length) { await wait(700); finish(); }
    };
    const finish = () => {
      let extra = '';
      if (sp.id === 'yesno') { const [c, rev] = drawn[0]; extra = `<p class="poem">${rev ? '倾向于：否，或暂时不' : (c.major || c.suit === 1 || c.suit === 3 ? '倾向于：是' : '倾向于：是，但要多花力气')}</p>`; }
      const majors = drawn.filter(x => x[0].major).length, revs = drawn.filter(x => x[1]).length;
      const suitCnt = [0, 0, 0, 0]; drawn.forEach(([c]) => { if (!c.major) suitCnt[c.suit]++; });
      const dom = suitCnt.indexOf(Math.max(...suitCnt));
      const overview = `${majors >= Math.ceil(drawn.length / 2) ? '大阿卡纳偏多，这件事对你影响深远。' : '小阿卡纳为主，多是日常层面的事，可以靠行动改变。'}${Math.max(...suitCnt) > 0 && drawn.length > 2 ? `${W.SUITS[dom].n}（${W.SUITS[dom].s}）最多。` : ''}${revs > drawn.length / 2 ? '逆位较多，有些能量卡住了，先处理内在的顾虑。' : ''}`;
      const html = `<h3>${esc(sp.n)}</h3>${extra}<dl class="kv">${drawn.map(([c, rev], i) => `<dt>${esc(sp.pos[i])}</dt><dd><b>${esc(c.name)}${rev ? '（逆位）' : '（正位）'}</b> ${esc(c.en)}<br>${esc(rev ? c.rev : c.up)}</dd>`).join('')}</dl>${drawn.length > 1 ? `<p>${overview}</p>` : ''}`;
      showResult(out, html, { m: `塔罗·${sp.n}`, text: drawn.map(([c, rev], i) => `${sp.pos[i]}：${c.name}${rev ? '逆位' : '正位'}（${rev ? c.rev : c.up}）`).join('\n') + (drawn.length > 1 ? '\n' + overview : '') });
    };
    const shuf = async () => {
      reset(); const fan = $('#tfan'); fan.classList.add('shuffling'); $('#tmsg').textContent = '洗牌中……';
      await wait(1100); fan.classList.remove('shuffling');
      deck = shuffle(W.TAROT); ready = true;
      $('#tmsg').textContent = `请从牌中抽 ${sp.pos.length} 张`; $('#tauto').classList.remove('hidden');
    };
    $('#tshuf').onclick = shuf;
    $('#tfan').onclick = e => { if (e.target.closest('.card')) pick(); };
    $('#tauto').onclick = async () => { while (ready && drawn.length < sp.pos.length) { await pick(); await wait(300); } };
  });

// ================= 雷诺曼 =================
view('lenormand', '雷诺曼', '源自 19 世纪法国的 36 张小牌，读法像造句：把相邻的牌连起来读。', `${askRow()}
  ${seg('ls', [['3', '三张线'], ['5', '五张线'], ['9', '九宫格']], '3')}
  <div class="stage"><div class="spread" id="lsp"></div><div class="row"><button class="btn red" id="lgo2">洗牌抽牌</button></div></div>`,
  (root, out) => {
    bindAsk(root); let n = 3; bindSeg(root, 'ls', v => { n = +v; });
    $('#lgo2').onclick = async () => {
      out.innerHTML = '';
      const cs = shuffle(W.LENORMAND.map((c, i) => ({ id: i, name: c[0], m: c[1] }))).slice(0, n);
      $('#lsp').style.gridTemplateColumns = n === 9 ? 'repeat(3,minmax(0,1fr))' : '';
      $('#lsp').innerHTML = cs.map(c => `<button class="card" type="button"><div class="in"><div class="bk"></div><div class="fc"><small>${c.id + 1}</small><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="18" fill="none" stroke="#b4231b" stroke-width="3"/><text x="30" y="38" text-anchor="middle" font-size="22" fill="#b4231b" font-family="Ma Shan Zheng, serif">${esc(c.name[0])}</text></svg><b>${esc(c.name)}</b></div></div></button>`).join('');
      for (const el of $$('#lsp .card')) { await wait(220); el.classList.add('open'); }
      await wait(600);
      const sentence = cs.map(c => c.m.split('、')[0]).join(' → ');
      const html = `<h3>${esc(cs.map(c => c.name).join(' · '))}</h3><p class="poem" style="font-size:17px">${esc(sentence)}</p><dl class="kv">${cs.map((c, i) => `<dt>${n === 9 ? ['左上', '上', '右上', '左', '中心', '右', '左下', '下', '右下'][i] : '第' + (i + 1) + '张'}</dt><dd><b>${esc(c.name)}</b>：${esc(c.m)}</dd>`).join('')}</dl><p class="note">${n === 9 ? '九宫格以中心牌为主题，中间一行是现在，上行是想法与影响，下行是基础与结果。' : '从左往右读，第一张是主题，最后一张是走向。'}</p>`;
      showResult(out, html, { m: '雷诺曼', text: cs.map(c => `${c.name}（${c.m}）`).join(' → ') });
    };
  });

// ================= 星座运势 =================
const COLORS = ['朱红', '金色', '天蓝', '墨绿', '月白', '藕粉', '琥珀', '靛青', '珊瑚橙', '薄荷绿', '香槟', '酒红'];
const AREA = {
  综合: ['今天适合低调做事，别太在意别人的评价。', '状态平稳，按部就班就能把事情做好。', '思路清晰，适合推进搁置的计划。', '好运加持，适合主动出击、展示自己。', '能量满格，想做的事大胆去做。'],
  爱情: ['情绪容易敏感，先照顾好自己的心。', '感情平淡，可以制造一点小惊喜。', '沟通顺畅，适合说出心里话。', '魅力上升，单身的人容易被注意到。', '甜度爆表，适合约会和表白。'],
  事业: ['小心细节出错，重要文件多检查。', '工作量偏大，先排好优先级。', '合作顺利，适合开会和协调。', '有被赏识的机会，记得把功劳说出来。', '效率超高，难题迎刃而解。'],
  财运: ['控制冲动消费，钱包要捂紧。', '收支平衡，适合记账理财。', '有小进账，可以犒劳自己一下。', '偏财运不错，但别贪心。', '财运亨通，适合谈加薪和生意。'],
  健康: ['容易疲惫，今晚早点睡。', '注意肩颈，久坐要起来活动。', '精神不错，适合运动出汗。', '身心轻松，胃口也好。', '活力四射，状态极佳。'],
};
const ELEM_MATCH = { '火火': 85, '火风': 92, '火土': 58, '火水': 50, '风风': 82, '风土': 55, '风水': 62, '土土': 84, '土水': 93, '水水': 86 };
function elemScore(a, b) { return ELEM_MATCH[a + b] ?? ELEM_MATCH[b + a]; }
view('zodiac', '星座运势', '选择星座或填生日，看今日运势；也可以选两个星座看配对。', `
  ${seg('zm', [['day', '今日运势'], ['pair', '星座配对']], 'day')}
  <div class="stage"><div id="zform"></div><div class="row" style="margin-top:10px"><button class="btn red" id="zgo">查看</button></div></div>`,
  (root, out) => {
    let mode = 'day';
    const opts = (id, sel) => `<select id="${id}">${W.ZODIAC.map((z, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${z[0]} ${z[1]}</option>`).join('')}</select>`;
    const bd = store.get('bd', {}); const myZ = bd.d ? W.zodiacOf(parseDate(bd.d).m, parseDate(bd.d).d) : 0;
    const forms = { day: `<div class="row"><label class="f">我的星座${opts('z1', myZ)}</label></div>`, pair: `<div class="row"><label class="f">我${opts('z1', myZ)}</label><label class="f">TA${opts('z2', 6)}</label></div>` };
    const render = () => { $('#zform').innerHTML = forms[mode]; };
    render(); bindSeg(root, 'zm', v => { mode = v; render(); out.innerHTML = ''; });
    $('#zgo').onclick = () => {
      const a = +$('#z1').value, za = W.ZODIAC[a];
      if (mode === 'day') {
        const r = seeded(todayStr() + za[0]);
        const sc = Object.keys(AREA).map(k => [k, 1 + Math.floor(r() * 5)]);
        sc[0][1] = Math.max(2, Math.round(sc.slice(1).reduce((s, x) => s + x[1], 0) / 4));
        const match = W.ZODIAC[(a + 4 + Math.floor(r() * 2) * 4) % 12][0];
        const html = `<h3>${za[1]} ${za[0]} · 今日</h3><span class="tag">${za[3]}象</span><span class="tag mid">守护星 ${za[4]}</span>
          <dl class="kv">${sc.map(([k, v]) => `<dt>${k}</dt><dd><span style="color:var(--gold2)">${stars(v)}</span> ${AREA[k][v - 1]}</dd>`).join('')}<dt>幸运色</dt><dd>${COLORS[Math.floor(r() * 12)]}</dd><dt>幸运数字</dt><dd>${1 + Math.floor(r() * 9)}</dd><dt>速配星座</dt><dd>${match}</dd><dt>星座特质</dt><dd>${za[5]}</dd></dl>
          <p class="note">同一天同一星座看到的结果相同。天文学上，由于岁差，太阳实际所在星座已与两千年前的划分错开约一个星座。</p>`;
        showResult(out, html, { m: '星座运势', text: `${za[0]}今日：${sc.map(([k, v]) => `${k}${v}星，${AREA[k][v - 1]}`).join(' ')}` });
      } else {
        const b = +$('#z2').value, zb = W.ZODIAC[b];
        const s = elemScore(za[3], zb[3]);
        const d = Math.min((a - b + 12) % 12, (b - a + 12) % 12);
        const aspect = { 0: '同星座：太懂彼此，也容易看到自己的缺点', 1: '相邻：性格互补，需要时间磨合', 2: '六分相：轻松愉快，像好朋友', 3: '四分相：有火花也有摩擦', 4: '三分相：天生合拍，相处舒服', 5: '梅花相：需要互相调整', 6: '对宫：互相吸引，也互为镜子' }[d];
        const html = `<h3>${za[0]} × ${zb[0]}</h3><span class="tag">${za[3]}象 + ${zb[3]}象</span><div class="bars"><div><span>契合度</span><s><i style="width:${s}%"></i></s><span>${s}</span></div></div><dl class="kv"><dt>元素</dt><dd>${za[3]}与${zb[3]}：${s >= 85 ? '互相成就，很合拍' : s >= 60 ? '有差异也有吸引' : '节奏不同，需要包容'}</dd><dt>相位</dt><dd>${aspect}</dd></dl><p class="note">心理学研究（如 Carlson 1985 年发表在 Nature 上的双盲实验）没有发现星座能预测性格或关系，好好沟通比星座更重要。</p>`;
        showResult(out, html, { m: '星座配对', text: `${za[0]} × ${zb[0]}：契合度 ${s}，${aspect}` });
      }
    };
  });

// ================= 生命灵数 =================
function reduceNum(n) { const steps = [n]; while (n > 9 && ![11, 22, 33].includes(n)) { n = String(n).split('').reduce((s, x) => s + +x, 0); steps.push(n); } return [n, steps]; }
view('numerology', '生命灵数', '把出生日期的每一位数字相加，一直加到个位数（11、22、33 为大师数，保留），就是你的生命灵数。', `
  <div class="stage"><div class="row">${bdInputs('n', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="ngo">计算</button></div></div>`,
  (root, out) => {
    $('#ngo').onclick = () => {
      const v = $('#nd').value; if (!v) return; saveBd(v);
      const digits = v.replace(/-/g, '').split('').map(Number);
      const sum = digits.reduce((s, x) => s + x, 0);
      const [n, steps] = reduceNum(sum);
      const [bd] = reduceNum(+v.slice(8, 10));
      const y = new Date().getFullYear();
      const [py] = reduceNum(String(y).split('').concat(v.slice(5, 7).split(''), v.slice(8, 10).split('')).reduce((s, x) => s + +x, 0));
      const N = W.NUMEROLOGY[n];
      const html = `<h3>生命灵数 ${n}</h3><span class="tag">${esc(N[0])}</span><span class="tag mid">生日数 ${bd}</span><span class="tag low">${y} 流年数 ${py}</span>
        <dl class="kv"><dt>计算</dt><dd>${digits.join('+')} = ${steps.join(' → ')}</dd><dt>解读</dt><dd>${esc(N[1])}</dd><dt>生日数 ${bd}</dt><dd>${esc(W.NUMEROLOGY[bd]?.[0] || '')}：天生的小天赋。</dd><dt>流年 ${py}</dt><dd>今年的主题偏向“${esc(W.NUMEROLOGY[py]?.[0] || '')}”。</dd></dl>
        <p class="note">生命灵数源于古希腊毕达哥拉斯学派的“数即万物”思想，现代版本在 20 世纪流行起来。</p>`;
      showResult(out, html, { m: '生命灵数', text: `生命灵数 ${n}（${N[0]}）：${N[1]} 流年 ${py}。` });
    };
  });

// ================= 卢恩符文 =================
view('rune', '卢恩符文', '北欧古代文字，每个符文都有含义。从袋中摸出石头，倒着出来的就是逆位（有些符文没有逆位）。', `${askRow()}
  ${seg('rs', [['1', '单符文'], ['3', '三符文：过去·现在·未来'], ['5', '五符文十字']], '1')}
  <div class="stage"><div class="row" id="rsp" style="min-height:90px"></div><div class="row" style="margin-top:12px"><button class="btn red" id="rgo">从袋中摸石</button></div></div>`,
  (root, out) => {
    bindAsk(root); let n = 1; bindSeg(root, 'rs', v => { n = +v; });
    $('#rgo').onclick = async () => {
      out.innerHTML = ''; $('#rsp').innerHTML = '';
      const rs = shuffle(W.RUNES).slice(0, n).map(r => [r, !!r[3] && rnd(2) === 1]);
      for (const [r, rev] of rs) { $('#rsp').insertAdjacentHTML('beforeend', `<div class="stone ${rev ? 'rev' : ''}" aria-label="${esc(r[1])}">${r[0]}</div>`); await wait(450); }
      const pos = n === 1 ? ['指引'] : n === 3 ? ['过去', '现在', '未来'] : ['现状', '挑战', '过去', '未来', '结果'];
      const html = `<h3>${esc(rs.map(x => x[0][1].split(' ')[0]).join(' · '))}</h3><dl class="kv">${rs.map(([r, rev], i) => `<dt>${pos[i]}</dt><dd><span style="font-family:'Noto Sans Runic';font-size:22px">${r[0]}</span> <b>${esc(r[1])}</b>${rev ? '（逆位）' : ''}<br>${esc(rev ? r[3] : r[2])}</dd>`).join('')}</dl>`;
      showResult(out, html, { m: '卢恩符文', text: rs.map(([r, rev], i) => `${pos[i]}：${r[1]}${rev ? '逆位' : ''}（${rev ? r[3] : r[2]}）`).join('\n') });
    };
  });

// ================= 御神签 =================
view('omikuji', '御神签', '日本神社的求签。投币、摇签筒，抽到的签纸从大吉到大凶，凶签可以系在神社的绳上“留下坏运”。', `${askRow()}
  <div class="stage"><div id="osl" style="min-height:40px"></div><div class="row" style="margin-top:12px"><button class="btn red" id="ogo">抽签</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    $('#ogo').onclick = async () => {
      out.innerHTML = '';
      let t = rnd(OMI_TOTAL), i = 0; while (t >= CN.OMI_W[i]) { t -= CN.OMI_W[i]; i++; }
      const [lv, tier] = CN.OMI_LV[i];
      const cats = Object.entries(CN.OMI_CAT).map(([k, v]) => [k, v[Math.min(3, Math.max(0, 3 - tier + (rnd(3) === 0 ? (tier < 3 ? 1 : 0) : 0)))]]);
      const no = rnd(100) + 1;
      $('#osl').innerHTML = `<div class="slip">第${no}番<br><b>${lv}</b><br>${cats.slice(0, 4).map(c => `${c[0]}：${c[1]}`).join('<br>')}</div>`;
      await wait(900);
      const html = `<h3>第 ${no} 番 · ${lv}</h3>${lvTag(lv)}<dl class="kv">${cats.map(c => `<dt>${c[0]}</dt><dd>${c[1]}</dd>`).join('')}</dl><p class="note">${tier === 0 ? '抽到凶签别担心：日本习俗是把签纸系在神社里，把坏运留下，然后转运。' : '吉签可以带回家，当作护身的提醒。'}日本御神签各级比例因神社而异，这里按常见比例随机。</p>`;
      showResult(out, html, { m: '御神签', text: `第${no}番 ${lv}：${cats.map(c => c[0] + '·' + c[1]).join('；')}` });
    };
  });
const OMI_TOTAL = CN.OMI_W.reduce((s, x) => s + x, 0);

// ================= 玛雅历 =================
function jdn(y, m, d) { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; }
view('maya', '玛雅历', '古代玛雅人的卓尔金历由 13 个数字（调性）和 20 个日符组合，260 天一轮。按通用的 GMT 换算（584283），算出你出生那天的日符。', `
  <div class="stage"><div class="row">${bdInputs('m', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="mygo">查我的玛雅日符</button></div></div>`,
  (root, out) => {
    $('#mygo').onclick = () => {
      const v = $('#md').value; if (!v) return; saveBd(v);
      const { y, m, d } = parseDate(v), diff = jdn(y, m, d) - 584283;
      const tone = ((diff + 3) % 13 + 13) % 13 + 1, sign = ((diff + 19) % 20 + 20) % 20;
      const s = W.MAYA[sign];
      const t = jdn(...(() => { const n = new Date(); return [n.getFullYear(), n.getMonth() + 1, n.getDate()]; })()) - 584283;
      const tt = ((t + 3) % 13 + 13) % 13 + 1, ts = ((t + 19) % 20 + 20) % 20;
      const html = `<h3>${tone} ${esc(s[0])} · ${esc(s[1])}</h3><span class="tag">调性 ${tone}：${W.MAYA_TONE[tone]}</span>
        <dl class="kv"><dt>日符</dt><dd>${esc(s[1])}（${esc(s[0])}）：${esc(s[2])}</dd><dt>调性</dt><dd>${tone} 号调性的关键词是“${W.MAYA_TONE[tone]}”。</dd><dt>今天</dt><dd>${tt} ${esc(W.MAYA[ts][0])}（${esc(W.MAYA[ts][1])}）日，关键词：${esc(W.MAYA[ts][2])}</dd></dl>
        <p class="note">调性名称借用了现代流行的说法；传统玛雅历法中数字本身也被视为神圣的力量。</p>`;
      showResult(out, html, { m: '玛雅历', text: `玛雅日符 ${tone} ${s[0]}（${s[1]}）：${s[2]}` });
    };
  });

// ================= MBTI =================
view('mbti', 'MBTI 性格测试', '20 道题，凭第一感觉选。测完会得到 16 型人格中的一种。已知道类型的话，可以直接选。', `
  <div class="row l"><label class="f">直接选择类型<select id="mknown"><option value="">— 我要做测试 —</option>${Object.keys(W.MBTI).map(k => `<option>${k}</option>`).join('')}</select></label></div>
  <div id="mqs">${W.MBTI_Q.map((q, i) => `<div class="q"><p>${i + 1}. ${esc(q[0])}</p><div class="likert" data-q="${i}"><span>不同意</span>${[-2, -1, 0, 1, 2].map(v => `<button type="button" data-v="${v}" aria-pressed="false" aria-label="${['很不同意', '不同意', '中立', '同意', '很同意'][v + 2]}"></button>`).join('')}<span>同意</span></div></div>`).join('')}</div>
  <div class="row"><button class="btn red" id="mgo2">看结果</button></div><p class="note" id="mmsg"></p>`,
  (root, out) => {
    const ans = store.get('mbtiAns', {});
    const paint = () => $$('.likert', root).forEach(l => $$('button', l).forEach(b => b.setAttribute('aria-pressed', ans[l.dataset.q] === +b.dataset.v)));
    paint();
    $('#mqs').onclick = e => { const b = e.target.closest('.likert button'); if (!b) return; ans[b.parentElement.dataset.q] = +b.dataset.v; store.set('mbtiAns', ans); paint(); };
    const showType = (type, pct) => {
      const M = W.MBTI[type];
      const dims = [['E', 'I', '外向', '内向'], ['S', 'N', '实感', '直觉'], ['T', 'F', '思考', '情感'], ['J', 'P', '判断', '知觉']];
      const html = `<h3>${type} · ${esc(M[0])}</h3><p>${esc(M[1])}</p>${pct ? `<div class="bars">${dims.map((d, i) => `<div><span>${d[2]} ${d[0]}</span><s><i style="width:${pct[i]}%"></i></s><span>${pct[i]}%</span></div>`).join('')}</div>` : ''}
        <p class="note">MBTI 根据荣格的心理类型理论编制，在流行文化中很受欢迎；但心理学界指出它的重测信度有限（不少人几周后再测会换类型，见 Pittenger, 2005），学术研究更常用“大五人格”。把它当作了解自己的一面镜子就好。</p>`;
      store.set('mbti', type);
      showResult(out, html, { m: 'MBTI', text: `MBTI：${type}（${M[0]}）${M[1]}` });
    };
    $('#mknown').onchange = e => { if (e.target.value) showType(e.target.value); };
    $('#mgo2').onclick = () => {
      const left = W.MBTI_Q.length - Object.keys(ans).length;
      if (left > 0) { $('#mmsg').textContent = `还有 ${left} 题没选`; return; }
      $('#mmsg').textContent = '';
      const sc = { EI: 0, SN: 0, TF: 0, JP: 0 };
      W.MBTI_Q.forEach((q, i) => { sc[q[1]] += ans[i]; });
      const type = (sc.EI >= 0 ? 'E' : 'I') + (sc.SN >= 0 ? 'S' : 'N') + (sc.TF >= 0 ? 'T' : 'F') + (sc.JP >= 0 ? 'J' : 'P');
      const pct = ['EI', 'SN', 'TF', 'JP'].map(k => Math.round((sc[k] + 10) / 20 * 100));
      showType(type, pct);
    };
  });

// ================= 情侣姓名配对 =================
const FUXING = ['欧阳', '司马', '上官', '诸葛', '东方', '皇甫', '尉迟', '公孙', '慕容', '长孙', '宇文', '司徒', '令狐', '夏侯', '轩辕', '端木', '独孤', '南宫', '西门', '百里', '呼延', '万俟', '澹台', '公冶', '申屠'];
const isHan = c => /[\u3400-\u9fff]/.test(c);
function strokeOf(c) { if (isHan(c)) return hasCn ? (cnchar.stroke(c) || 8) : (c.charCodeAt(0) % 20 + 1); const p = 'abcdefghijklmnopqrstuvwxyz'.indexOf(c.toLowerCase()); return p < 0 ? 0 : p % 9 + 1; }
const TONE_MAP = { ā: 1, á: 2, ǎ: 3, à: 4, ē: 1, é: 2, ě: 3, è: 4, ī: 1, í: 2, ǐ: 3, ì: 4, ō: 1, ó: 2, ǒ: 3, ò: 4, ū: 1, ú: 2, ǔ: 3, ù: 4, ǖ: 1, ǘ: 2, ǚ: 3, ǜ: 4 };
function pyOf(c) {
  if (!isHan(c) || !hasCn) return { py: c.toLowerCase(), tone: 0, ini: c.toLowerCase()[0] || '' };
  const raw = String(cnchar.spell(c, 'tone')).toLowerCase();
  let tone = 0; for (const ch of raw) if (TONE_MAP[ch]) tone = TONE_MAP[ch];
  const plain = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ini = (plain.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxzcsryw])/) || [''])[0];
  return { py: plain, tone, ini, fin: plain.slice(ini.length) };
}
function splitName(n) { const f = FUXING.find(x => n.startsWith(x)); return f ? [f, n.slice(f.length)] : [n.slice(0, 1), n.slice(1)]; }
function wuge(name) {
  const [xing, ming] = splitName(name);
  const xs = [...xing].map(strokeOf), ms = [...ming].map(strokeOf);
  const sum = a => a.reduce((s, x) => s + x, 0);
  const tian = xs.length > 1 ? sum(xs) : xs[0] + 1;
  const ren = xs[xs.length - 1] + (ms[0] || 1);
  const di = ms.length > 1 ? sum(ms) : (ms[0] || 0) + 1;
  const zong = sum(xs) + sum(ms);
  const wai = ms.length < 2 && xs.length < 2 ? 2 : zong - ren + (xs.length > 1 ? 0 : 1);
  return { xing, ming, xs, ms, tian, ren, di, zong, wai };
}
const REL_SCORE = { 生: 92, 被生: 92, 比和: 82, 克: 52, 被克: 52 };
view('couple', '情侣姓名配对', '输入两个人的名字，从五格数理、五音五行（玄学），音韵流畅度、名字相似性（心理学研究）几个角度打分。生日、MBTI 选填，填了会更全面。同样的输入永远得到同样的结果。', `
  <div class="stage" style="text-align:left">
    <div class="row"><label class="f">你的名字<input id="ca" maxlength="12" value="张伟"></label><label class="f">TA 的名字<input id="cb" maxlength="12" value="李娜"></label></div>
    <details style="margin-top:8px"><summary>选填：生日与 MBTI</summary><div class="row" style="margin-top:8px"><label class="f">你的生日<input type="date" id="cad"></label><label class="f">TA 的生日<input type="date" id="cbd"></label></div>
    <div class="row"><label class="f">你的 MBTI<select id="cam"><option value="">不填</option>${Object.keys(W.MBTI).map(k => `<option>${k}</option>`).join('')}</select></label><label class="f">TA 的 MBTI<select id="cbm"><option value="">不填</option>${Object.keys(W.MBTI).map(k => `<option>${k}</option>`).join('')}</select></label></div></details>
    <div class="row" style="margin-top:12px"><button class="btn red" id="cgo">测一测</button></div></div>`,
  (root, out) => {
    const mine = store.get('mbti', ''); if (mine) $('#cam').value = mine;
    $('#cgo').onclick = () => {
      const A = ($('#ca').value || '').replace(/\s/g, ''), B = ($('#cb').value || '').replace(/\s/g, '');
      if (!A || !B) return;
      const fs = []; // [组, 名称, 分数, 权重, 说明, 依据]
      // 1 五格数理（玄学）
      const ga = wuge(A), gb = wuge(B);
      const ra = CN.shuLi(ga.ren), rb = CN.shuLi(gb.ren), za = CN.shuLi(ga.zong), zb = CN.shuLi(gb.zong);
      const xa = CN.weiXing(ga.ren), xb = CN.weiXing(gb.ren), rel = YI.rel(xa, xb);
      const s1 = Math.round(REL_SCORE[rel] * 0.7 + ((ra[1] + rb[1] + za[1] + zb[1]) / 12) * 100 * 0.3);
      fs.push(['玄学', '五格数理', s1, 25, `${A}：${ga.xs.concat(ga.ms).join('+')} 画，人格 ${ga.ren}（${ra[0]}·${xa}），总格 ${ga.zong}（${za[0]}）；${B}：${gb.xs.concat(gb.ms).join('+')} 画，人格 ${gb.ren}（${rb[0]}·${xb}），总格 ${gb.zong}（${zb[0]}）。两人人格五行${xa}与${xb}${{ 生: '相生', 被生: '相生', 比和: '比和', 克: '相克', 被克: '相克' }[rel]}。`, '民国时期由日本传入的“五格剖象法”，用笔画数推天格、人格、地格、总格、外格，再查 81 数理吉凶；人格代表性格核心。本站用简体笔画。']);
      // 2 五音五行（玄学）
      const la = pyOf([...ga.ming || ga.xing].pop()), lb = pyOf([...gb.ming || gb.xing].pop());
      const ya = CN.yinXing(la.ini), yb = CN.yinXing(lb.ini), rel2 = YI.rel(ya[1], yb[1]);
      fs.push(['玄学', '五音五行', REL_SCORE[rel2], 15, `平时最常被喊的名末字：“${[...ga.ming || ga.xing].pop()}”声母 ${la.ini || '零声母'} 属${ya[0]}（${ya[1]}），“${[...gb.ming || gb.xing].pop()}”声母 ${lb.ini || '零声母'} 属${yb[0]}（${yb[1]}），${{ 生: '相生', 被生: '相生', 比和: '比和', 克: '相克', 被克: '相克' }[rel2]}。`, '古代音韵学把声音分为喉、牙、舌、齿、唇五音并配五行，现代起名常用它看名字的“音律五行”。']);
      // 3 音韵流畅（心理学）
      const flow = (x, y) => {
        const q = [...(x.ming || x.xing), ...(y.ming || y.xing)].map(pyOf).map(p => p.tone).filter(Boolean);
        let df = 0; for (let i = 1; i < q.length; i++) if (q[i] !== q[i - 1]) df++;
        const pg = q.filter(t => t <= 2).length, zz = q.length - pg;
        return { q, df, pg, zz, s: q.length > 1 ? 50 + 35 * df / (q.length - 1) + (pg && zz ? 15 : 0) : 70 };
      };
      const f1 = flow(ga, gb), f2 = flow(gb, ga); // 两种念法取平均，顺序不影响结果
      const seq = f1.q, diff = f1.df, ping = f1.pg, ze = f1.zz;
      const s3 = Math.round((f1.s + f2.s) / 2);
      fs.push(['心理学', '音韵流畅度', s3, 15, `把两人名字连起来念（声调 ${seq.join('-') || '无'}）：${diff}/${Math.max(1, seq.length - 1)} 处声调有起伏，${ping && ze ? '平仄搭配' : '平仄单一'}，${s3 >= 80 ? '念起来很顺口' : s3 >= 65 ? '比较顺口' : '略拗口'}。`, '“加工流畅性”研究发现：越容易处理、念起来越顺的信息，人们越容易产生好感（Reber, Schwarz & Winkielman, 2004）。顺口的组合更容易被朋友记住和念叨。']);
      // 4 名字相似性（心理学）
      const pa = [...A].map(pyOf), pb = [...B].map(pyOf);
      const shareChar = [...A].filter(c => B.includes(c)).length;
      const iniA = new Set(pa.map(p => p.ini)), iniB = new Set(pb.map(p => p.ini));
      const shareIni = [...iniA].filter(x => x && iniB.has(x)).length;
      const finA = new Set(pa.map(p => p.fin)), finB = new Set(pb.map(p => p.fin));
      const shareFin = [...finA].filter(x => x && finB.has(x)).length;
      const s4 = Math.min(96, 58 + shareChar * 14 + shareIni * 9 + shareFin * 7);
      fs.push(['心理学', '名字相似性', s4, 15, `相同的字 ${shareChar} 个，相同的声母 ${shareIni} 个，相同的韵母 ${shareFin} 个。`, '“名字字母效应”发现人们偏爱自己名字里的字母（Nuttin, 1985）；“隐性自我主义”研究报告人们更容易被名字相似的人吸引（Jones 等, 2004）。不过后续研究（Simonsohn, 2011）认为部分效应来自统计偏差，所以这里权重不高。']);
      // 5 生肖 & 星座（选填）
      const ad = $('#cad').value, bd = $('#cbd').value;
      if (ad && bd && hasLunar) {
        const zi = v => { const { y, m, d } = parseDate(v); return CN.ZHI.indexOf(Solar.fromYmd(y, m, d).getLunar().getYearZhiByLiChun()); };
        const ia = zi(ad), ib = zi(bd), sr = CN.sxRel(ia, ib);
        fs.push(['玄学', '生肖合婚', sr[1], 10, `${CN.SX[ia]} 与 ${CN.SX[ib]}：${sr[0]}。${sr[2]}`, '传统合婚看地支的六合、三合、六冲、六害关系（以立春为年界）。']);
        const pa2 = parseDate(ad), pb2 = parseDate(bd);
        const xa2 = W.ZODIAC[W.zodiacOf(pa2.m, pa2.d)], xb2 = W.ZODIAC[W.zodiacOf(pb2.m, pb2.d)];
        fs.push(['玄学', '星座元素', elemScore(xa2[3], xb2[3]), 10, `${xa2[0]}（${xa2[3]}象）与 ${xb2[0]}（${xb2[3]}象）。`, '西方占星把十二星座分为火、土、风、水四元素，火风、土水被视为互补。双盲实验（Carlson, 1985）未发现占星有预测力，权重仅作趣味。']);
      }
      const ma = $('#cam').value, mb = $('#cbm').value;
      if (ma && mb) {
        const same = [0, 1, 2, 3].filter(i => ma[i] === mb[i]).length;
        const sn = ma[1] === mb[1];
        const s6 = Math.round(55 + same * 7 + (sn ? 12 : 0));
        fs.push(['心理学', 'MBTI 搭配', Math.min(95, s6), 10, `${ma} 与 ${mb}：${same} 个维度相同${sn ? '，感知方式（S/N）一致，聊天更容易同频' : '，感知方式不同，一个看细节一个看全局，可以互补'}。`, '一项覆盖三个国家、两万多对伴侣的研究发现，人格“相似”对关系满意度的影响很小，各自的情绪稳定、宜人性更关键（Dyrenforth 等, 2010）。']);
      }
      // 合成（姓名顺序不影响结果）
      const tw = fs.reduce((s, f) => s + f[3], 0);
      let score = Math.round(fs.reduce((s, f) => s + f[2] * f[3], 0) / tw);
      score = Math.max(41, Math.min(99, score));
      const band = score >= 88 ? ['天作之合', '上上'] : score >= 78 ? ['佳偶天成', '上吉'] : score >= 68 ? ['情投意合', '中吉'] : score >= 58 ? ['需要磨合', '中平'] : ['欢喜冤家', '中平'];
      const xuan = fs.filter(f => f[0] === '玄学'), sci = fs.filter(f => f[0] === '心理学');
      const avg = a => Math.round(a.reduce((s, f) => s + f[2] * f[3], 0) / a.reduce((s, f) => s + f[3], 0));
      const tips = ['多说具体的感谢：关系专家 Gottman 的长期观察发现，稳定的伴侣在冲突中正面与负面互动的比例约为 5:1。', '吵架时说“我感到……”，少说“你总是……”，可以减少防御心理。', '一起尝试新鲜事（新餐厅、短途旅行）能让关系保持新鲜感，这在“自我扩展”研究中得到支持。', '名字合不合只是开场白，真正决定关系的是日常怎么对待彼此。'];
      const html = `<h3>${esc(A)} ♥ ${esc(B)}</h3>${lvTag(band[1])}<span class="tag mid">${band[0]}</span>
        <p class="poem" style="font-size:44px;margin:6px 0">${score}<small style="font-size:16px"> 分</small></p>
        <div class="bars"><div><span>玄学</span><s><i style="width:${avg(xuan)}%"></i></s><span>${avg(xuan)}</span></div><div><span>心理学</span><s><i style="width:${avg(sci)}%"></i></s><span>${avg(sci)}</span></div></div>
        ${fs.map(f => `<div class="q"><p><b>${f[1]}</b> <span class="tag ${f[0] === '玄学' ? '' : 'mid'}">${f[0]}</span> <b style="float:right">${f[2]}</b></p><p>${esc(f[4])}</p><p class="note">依据：${esc(f[5])}</p></div>`).join('')}
        <dl class="kv"><dt>算法</dt><dd>各项按权重加权平均：五格 25、五音 15、音韵 15、相似 15、生肖 10、星座 10、MBTI 10（只计算填了的项）。</dd></dl>
        <p><b>给你们的心理学小建议</b></p><ul>${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="note">仅供娱乐。科学研究没有发现名字或星座能决定两个人是否合适。</p>`;
      showResult(out, html, { m: '情侣姓名配对', text: `${A} 与 ${B} 匹配度 ${score} 分（${band[0]}）。` + fs.map(f => `${f[1]} ${f[2]}：${f[4]}`).join(' ') });
    };
  });

// ================= 问 AI 大师 =================
view('ai', '问 AI 大师', '把心事说给解签师听，可以追问。它会结合传统说法和心理学给你建议。', `
  <div class="chat" id="chat"><div class="ai">你好，我是好运来的解签师。想问感情、事业、学业还是别的？也可以把你抽到的签、卦、牌告诉我。</div></div>
  <div class="row"><label class="f" style="flex-basis:100%"><textarea id="cin" maxlength="500" placeholder="说说你的问题……"></textarea></label></div>
  <div class="row"><button class="btn red" id="csend">发送</button></div><p class="note" id="cnote"></p>`,
  (root) => {
    const hist = [];
    if (!sample) $('#cnote').textContent = '这里暂时连不上 AI 解签师，可以先去玩其他占卜。';
    $('#csend').onclick = async () => {
      const q = ($('#cin').value || '').trim(); if (!q || !sample) return;
      $('#cin').value = '';
      const me = document.createElement('div'); me.className = 'me'; me.textContent = q;
      const box = document.createElement('div'); box.className = 'ai'; box.textContent = '……';
      $('#chat').append(me, box);
      hist.push({ role: 'user', content: (hist.length ? '' : MASTER + '\n\n') + q });
      try {
        const r = await sample(hist, { onText: ({ text }) => { box.textContent = text; }, modelTier: 'default', cache: false });
        hist.push({ role: 'assistant', content: r.text });
      } catch (e) { box.textContent = '解签师暂时离开了一下，稍后再试。'; hist.pop(); }
    };
  });

// ================= 记录 =================
view('history', '我的记录', '只保存在这台设备的浏览器里，最多 40 条。', `<div class="hist" id="hlist"></div><div class="row" style="margin-top:12px"><button class="btn ghost sm" id="hclear">清空记录</button></div>`,
  (root, out) => {
    const draw = () => {
      const h = store.get('hist', []);
      $('#hlist').innerHTML = h.length ? h.map((x, i) => `<button type="button" data-i="${i}"><small>${new Date(x.t).toLocaleString('zh-CN')} · ${esc(x.m)}</small>${esc(x.q ? '问：' + x.q + ' · ' : '')}${esc(x.text.split('\n')[0].slice(0, 60))}</button>`).join('') : '<p class="note">还没有记录，去求一签吧。</p>';
    };
    draw();
    $('#hlist').onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = store.get('hist', [])[+b.dataset.i]; out.innerHTML = `<div class="result"><h3>${esc(x.m)}</h3>${x.q ? `<p>所问：${esc(x.q)}</p>` : ''}<p style="white-space:pre-wrap">${esc(x.text)}</p></div>`; };
    $('#hclear').onclick = () => { store.set('hist', []); draw(); out.innerHTML = ''; };
  });

// 给第二批玩法（app-more.js）用的接口
window.HYL = { view, showResult, lvTag, seg, bindSeg, askRow, bindAsk, bdInputs, saveBd, hexResult, hexHTML, rnd, shuffle, seeded, esc, $, $$, wait, sleep, store, lunarOf, parseDate, todayStr, pyOf, strokeOf, jdn, wuge, splitName, METHODS, GAN_X, ZHI_X, get sample() { return sample; }, MASTER, askText,
  start() { renderGroups(); route(); } };
}
