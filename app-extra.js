{
'use strict';
const H = window.HYL, X = window.EXTRA, W = window.WEST, YI = window.YI, CN = window.CN;
const { view, showResult, lvTag, seg, bindSeg, askRow, bindAsk, bdInputs, saveBd, hexResult, rnd, shuffle, seeded, esc, $, $$, wait, store, lunarOf, parseDate, todayStr } = H;
const hasLunar = typeof window.Solar !== 'undefined';
const ZHI = '子丑寅卯辰巳午未申酉戌亥', SX = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
const add = (g, items, before) => { const grp = H.METHODS.find(x => x[0] === g); grp[2].splice(before == null ? grp[2].length : grp[2].length - before, 0, ...items); };
add('东方术数', [['yuelao', '缘', '月老灵签', '求姻缘，问感情'], ['jiaobei', '筊', '掷筊问神', '连得三个圣杯才算数'], ['taisui', '岁', '犯太岁查询', '今年明年冲不冲太岁'], ['benmingfo', '佛', '本命佛', '生肖守护本尊'], ['zeri', '吉', '黄道吉日', '搬家、开业、结婚挑日子'], ['xingming', '名', '姓名测试', '五格数理、三才五行'], ['daily', '日', '每日一卦', '今天的易经提醒'], ['guibu', '甲', '龟甲骨卜', '商代灼龟看裂纹']]);
add('西方占卜', [['poker', '牌', '扑克牌占卜', '吉普赛人的纸牌算命'], ['flower', '花', '生日花神', '十二花神与西方生日花']]);
add('世界各地', [['tree', '树', '凯尔特树历', '古爱尔兰的树木星座'], ['coffee', '啡', '土耳其咖啡', '咖啡渣里的图案'], ['blood', '血', '血型性格', '日本流行的血型占卜']]);
const zodiacIdx = v => { const { y, m, d } = parseDate(v); return hasLunar ? ZHI.indexOf(Solar.fromYmd(y, m, d).getLunar().getYearZhiByLiChun()) : ((y - 4) % 12 + 12) % 12; };

// ================= 月老灵签 =================
view('yuelao', '月老灵签', '心里默念对方的名字或你想求的姻缘，摇动签筒。', `${askRow()}
  <div class="stage"><svg class="tube" id="ytube" viewBox="0 0 220 260" style="width:170px;filter:hue-rotate(-12deg)">${$('#tube').innerHTML}</svg><div id="ystick"></div>
  <div class="row" style="margin-top:8px"><button class="btn red" id="ygo">求姻缘签</button></div></div>`,
  (root, out) => {
    bindAsk(root); let busy = false;
    const go = async () => {
      if (busy) return; busy = true; out.innerHTML = ''; $('#ystick').innerHTML = '';
      const t = $('#ytube'); t.classList.remove('shake'); void t.getBoundingClientRect(); t.classList.add('shake');
      await wait(1600); t.classList.remove('shake');
      const n = rnd(X.YUELAO.length), q = X.YUELAO[n];
      $('#ystick').innerHTML = `<span class="stick" style="background:linear-gradient(90deg,#e7a0a0,#f8d0d0,#d98080)">月老第${n + 1}签</span>`;
      await wait(500);
      showResult(out, `<h3>月老第 ${n + 1} 签 · ${esc(q[1])}</h3>${lvTag(q[0])}<div class="poem">${esc(q[2])}</div><dl class="kv"><dt>解曰</dt><dd>${esc(q[3])}</dd></dl>`, { m: '月老灵签', text: `月老第${n + 1}签 ${q[1]}（${q[0]}）\n${q[2]}\n解曰：${q[3]}` });
      busy = false;
    };
    $('#ygo').onclick = go; $('#ytube').onclick = go;
  });

// ================= 掷筊问神 =================
const JIAO = up => `<svg viewBox="0 0 64 64" style="width:64px;height:64px"><path d="M8 40 Q32 ${up ? 4 : 14} 56 40 Q32 ${up ? 30 : 52} 8 40Z" fill="${up ? '#c8321f' : '#7d120d'}" stroke="#4a0a05" stroke-width="2"/>${up ? '' : '<path d="M14 40 Q32 48 50 40" stroke="#e7b54a" stroke-width="2" fill="none"/>'}</svg>`;
view('jiaobei', '掷筊问神', '台湾与闽南的庙宇习俗：心里问一个是非题，掷出一对筊杯。一平一凸是圣杯（同意），两平是笑杯（笑而不答），两凸是阴杯（不同意）。要连续三次圣杯，才算神明真正应允。', `${askRow()}
  <div class="stage"><div class="jiao" id="jj"></div><div class="row" id="jrec" style="min-height:34px"></div><p class="note" id="jmsg">心中默念问题，然后掷筊</p><div class="row"><button class="btn red" id="jgo">掷筊</button><button class="btn ghost sm" id="jre">重新问</button></div></div>`,
  (root, out) => {
    bindAsk(root); let seq = [], busy = false;
    const reset = () => { seq = []; $('#jrec').innerHTML = ''; $('#jj').innerHTML = ''; out.innerHTML = ''; $('#jmsg').textContent = '心中默念问题，然后掷筊'; $('#jgo').disabled = false; };
    $('#jre').onclick = reset;
    $('#jgo').onclick = async () => {
      if (busy || seq.length >= 3) return; busy = true;
      const a = rnd(2), b = rnd(2);
      $('#jj').innerHTML = `<span class="toss">${JIAO(a)}</span><span class="toss">${JIAO(b)}</span>`;
      await wait(850);
      const r = a !== b ? '圣杯' : a ? '笑杯' : '阴杯'; seq.push(r);
      $('#jrec').insertAdjacentHTML('beforeend', `<span class="tag ${r === '圣杯' ? '' : r === '笑杯' ? 'mid' : 'low'}">第${seq.length}次 ${r}</span>`);
      let done = false, verdict;
      if (r !== '圣杯') { done = true; verdict = r === '笑杯' ? ['笑而不答', '中平', '神明笑而不答：可能问题问得不清楚，或者答案你心里早就有了。换个问法再问。'] : ['不宜', '下', '神明不同意：这件事暂时不宜，或者方向需要调整。']; }
      else if (seq.length === 3) { done = true; verdict = ['应允', '上上', '连续三次圣杯：神明应允，放心去做。']; }
      $('#jmsg').textContent = done ? verdict[2] : `圣杯！还需要再掷 ${3 - seq.length} 次`;
      if (done) {
        $('#jgo').disabled = true;
        showResult(out, `<h3>${verdict[0]}</h3>${lvTag(verdict[1])}<p>${verdict[2]}</p><p class="note">每次掷出圣杯的概率约一半，连续三次约 1/8。拿不定主意时，掷筊的真正作用往往是帮你听见心里的期待：结果出来那一刻，你是松了口气还是有点失望？</p>`, { m: '掷筊问神', text: `${seq.join('、')}：${verdict[2]}` });
      }
      busy = false;
    };
  });

// ================= 犯太岁 =================
const XING = [[2, 5], [5, 8], [8, 2], [1, 10], [10, 7], [7, 1], [0, 3], [3, 0]];
const PO = [[0, 9], [6, 3], [2, 11], [8, 5], [4, 1], [10, 7]];
const HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
const has = (list, a, b) => list.some(p => p[0] === a && p[1] === b) || list.some(p => p[1] === a && p[0] === b);
function taisuiRel(me, yr) {
  const r = [];
  if (me === yr) r.push(['值太岁', '本命年，变动多，宜稳中求进。']);
  if ((me + 6) % 12 === yr) r.push(['冲太岁', '与太岁相冲，冲力最大，宜主动求变，出行、换工作、搬家都可以“以动化冲”。']);
  if (me !== yr && XING.some(p => p[0] === me && p[1] === yr)) r.push(['刑太岁', '容易有口舌是非，凡事多守规矩，签约看仔细。']);
  if (me === yr && [4, 6, 9, 11].includes(me)) r.push(['自刑', '辰、午、酉、亥本命年又逢自刑，情绪起伏大，多照顾自己。']);
  if (has(HAI, me, yr)) r.push(['害太岁', '容易有小人和误会，防人之心不可无，说话留余地。']);
  if (has(PO, me, yr)) r.push(['破太岁', '计划容易被打乱，大事多留后手。']);
  return r;
}
view('taisui', '犯太岁查询', '太岁是值年的神，与当年地支有冲、刑、害、破关系的生肖，民间称为“犯太岁”。以立春为界划分年份。', `
  <div class="stage"><div class="row">${bdInputs('ts', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="tsgo">查一查</button></div></div>`,
  (root, out) => {
    $('#tsgo').onclick = () => {
      const v = $('#tsd').value; if (!v) return; saveBd(v);
      const me = zodiacIdx(v);
      const now = lunarOf(new Date());
      const yNow = now ? ZHI.indexOf(now.getYearZhiByLiChun()) : ((new Date().getFullYear() - 4) % 12);
      const years = [[now ? now.getYearInGanZhiByLiChun() : '', yNow], ['', (yNow + 1) % 12]];
      const gzNext = now ? '甲乙丙丁戊己庚辛壬癸'[('甲乙丙丁戊己庚辛壬癸'.indexOf(now.getYearInGanZhiByLiChun()[0]) + 1) % 10] + ZHI[(yNow + 1) % 12] : '';
      years[1][0] = gzNext;
      const rows = years.map(([gz, yz], i) => { const r = taisuiRel(me, yz); return `<dt>${i ? '明年' : '今年'} ${esc(gz)}${SX[yz]}年</dt><dd>${r.length ? r.map(x => `<b>${x[0]}</b>：${x[1]}`).join('<br>') : '不犯太岁，平稳之年。'}</dd>`; }).join('');
      const curRel = taisuiRel(me, yNow);
      const html = `<h3>属${SX[me]}</h3>${curRel.length ? `<span class="tag low">今年${curRel.map(x => x[0]).join('、')}</span>` : '<span class="tag">今年不犯太岁</span>'}<dl class="kv">${rows}</dl>
        <p class="note">民间化太岁的做法有拜太岁、戴红色饰物等。换个角度看，“犯太岁”的年份提醒你多留意变化、照顾好身体和人际，本身就是一种积极的自我管理。</p>`;
      showResult(out, html, { m: '犯太岁查询', text: `属${SX[me]}，今年${curRel.length ? curRel.map(x => x[0]).join('、') : '不犯太岁'}` });
    };
  });

// ================= 本命佛 =================
view('benmingfo', '本命佛', '民间流传的“八大守护神”说法：每个生肖都有一位守护本尊，常被做成吊坠随身佩戴。以立春为界划分生肖。', `
  <div class="stage"><div class="row">${bdInputs('bm', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="bmgo">请本命佛</button></div></div>`,
  (root, out) => {
    $('#bmgo').onclick = () => {
      const v = $('#bmd').value; if (!v) return; saveBd(v);
      const s = SX[zodiacIdx(v)], f = X.BENMINGFO[s];
      showResult(out, `<h3>${f[0]}</h3><span class="tag">属${s}</span><p>${f[1]}</p><p class="note">本命佛之说源自民间，与佛教经典没有直接对应。心存善念、踏实做事，就是最好的护佑。</p>`, { m: '本命佛', text: `属${s}的本命佛是${f[0]}：${f[1]}` });
    };
  });

// ================= 黄道吉日 =================
const EVENTS = ['嫁娶', '移徙', '入宅', '开市', '出行', '订盟', '纳采', '安床', '动土', '修造', '交易', '纳财', '求嗣', '祭祀', '理发', '入学'];
view('zeri', '黄道吉日', '选一件事和一个月份，从老黄历里挑出宜做这件事的日子。填了生日的话，还会避开冲你生肖的日子。', `
  <div class="stage"><div class="row"><label class="f">要办的事<select id="zre">${EVENTS.map(e => `<option>${e === '移徙' ? '移徙（搬家）' : e === '开市' ? '开市（开业）' : e === '嫁娶' ? '嫁娶（结婚）' : e}</option>`).join('')}</select></label>
  <label class="f">月份<input type="month" id="zrm" value="${todayStr().slice(0, 7)}"></label><label class="f">我的生日（选填）<input type="date" id="zrb"></label></div>
  <div class="row" style="margin-top:10px"><button class="btn red" id="zrgo">挑日子</button></div></div>`,
  (root, out) => {
    const bd = store.get('bd', {}); if (bd.d) $('#zrb').value = bd.d;
    $('#zrgo').onclick = () => {
      if (!hasLunar) return;
      const ev = $('#zre').value.split('（')[0];
      const [y, m] = ($('#zrm').value || todayStr().slice(0, 7)).split('-').map(Number);
      const mySx = $('#zrb').value ? SX[zodiacIdx($('#zrb').value)] : '';
      const days = new Date(y, m, 0).getDate(), hits = [];
      for (let d = 1; d <= days; d++) {
        const l = Solar.fromYmd(y, m, d).getLunar();
        if (!l.getDayYi().includes(ev) || l.getDayJi().includes(ev)) continue;
        const chong = l.getDayChongShengXiao();
        hits.push({ d, wk: '日一二三四五六'[new Date(y, m - 1, d).getDay()], lunar: `${l.getMonthInChinese()}月${l.getDayInChinese()}`, gz: l.getDayInGanZhi(), chong, bad: chong === mySx, huang: l.getDayTianShenType() === '黄道', zx: l.getZhiXing() });
      }
      const good = hits.filter(h => !h.bad);
      const html = `<h3>${y} 年 ${m} 月宜${esc(ev)}</h3><span class="tag">${good.length} 天可选</span>${mySx ? `<span class="tag mid">已避开冲${mySx}的日子</span>` : ''}
        ${hits.length ? `<div class="scroll"><table class="zg"><tr><th>日期</th><th>农历</th><th>干支</th><th>冲</th><th>备注</th></tr>${hits.map(h => `<tr style="${h.bad ? 'opacity:.45' : ''}"><td><b>${m}月${h.d}日</b> 周${h.wk}</td><td>${esc(h.lunar)}</td><td>${esc(h.gz)}</td><td>冲${esc(h.chong)}</td><td>${h.bad ? '冲你生肖' : h.huang ? '黄道日' : '黑道日'} · ${esc(h.zx)}</td></tr>`).join('')}</table></div>` : '<p>这个月没有宜办这件事的日子，换个月份看看。</p>'}
        <p class="note">黄道日比黑道日更吉。真正办事时，也别忘了看天气、交通和大家有没有空。</p>`;
      showResult(out, html, { m: '黄道吉日', text: `${y}年${m}月宜${ev}：${good.map(h => `${m}月${h.d}日（${h.lunar}${h.huang ? '，黄道' : ''}）`).join('、') || '无'}` });
    };
  });

// ================= 姓名测试 =================
view('xingming', '姓名测试', '按五格剖象法，用笔画算出天格、人格、地格、外格、总格，再看 81 数理吉凶和天人地三才的五行生克。', `
  <div class="stage"><div class="row"><label class="f">姓名<input id="xmn" maxlength="8" value="张伟"></label></div><div class="row" style="margin-top:10px"><button class="btn red" id="xmgo">测名字</button></div></div>`,
  (root, out) => {
    $('#xmgo').onclick = () => {
      const n = ($('#xmn').value || '').replace(/\s/g, ''); if (!n) return;
      const g = H.wuge(n);
      const ge = [['天格', g.tian, '祖运，影响较小'], ['人格', g.ren, '主运，性格核心'], ['地格', g.di, '前运，青少年时期'], ['外格', g.wai, '副运，社交与外缘'], ['总格', g.zong, '后运，中晚年']];
      const x = v => CN.weiXing(v);
      const rel = (a, b) => ({ 生: '相生', 被生: '相生', 比和: '比和', 克: '相克', 被克: '相克' }[YI.rel(a, b)]);
      const sc = [x(g.tian), x(g.ren), x(g.di)];
      const r1 = rel(sc[0], sc[1]), r2 = rel(sc[1], sc[2]);
      const sancai = r1 !== '相克' && r2 !== '相克' ? ['吉', '三才顺生，基础稳固，做事容易得到支持。'] : r1 === '相克' && r2 === '相克' ? ['凶', '三才相克较多，压力感偏重，宜多给自己留余地。'] : ['半吉', '三才有生有克，顺逆参半，靠后天努力调整。'];
      const total = ge.reduce((s, q) => s + CN.shuLi(q[1])[1], 0);
      const score = Math.round(40 + total / 15 * 45 + (sancai[0] === '吉' ? 15 : sancai[0] === '半吉' ? 8 : 0));
      const html = `<h3>${esc(n)} · ${score} 分</h3>${lvTag(score >= 80 ? '上吉' : score >= 65 ? '中吉' : score >= 50 ? '中平' : '下')}<span class="tag mid">${esc(g.xing)}${[...g.xing].length > 1 ? '（复姓）' : ''} ${esc(g.ming)}</span>
        <dl class="kv"><dt>笔画</dt><dd>${[...n].map((c, i) => `${esc(c)} ${g.xs.concat(g.ms)[i]}`).join('，')}（简体笔画）</dd>${ge.map(q => `<dt>${q[0]} ${q[1]}</dt><dd>${CN.shuLi(q[1])[0]} · ${x(q[1])} · ${q[2]}</dd>`).join('')}
        <dt>三才</dt><dd>${sc.join('-')}：天人${r1}、人地${r2}，${sancai[0]}。${sancai[1]}</dd></dl>
        <p class="note">五格剖象法由日本熊崎健翁在 20 世纪初提出，传统上用康熙字典的繁体笔画，本站按简体笔画计算，结果会有出入。名字最重要的还是寓意和好听。</p>`;
      showResult(out, html, { m: '姓名测试', text: `${n}：${ge.map(q => `${q[0]}${q[1]}(${CN.shuLi(q[1])[0]})`).join(' ')}，三才${sc.join('')}${sancai[0]}，${score}分` });
    };
  });

// ================= 每日一卦 =================
view('daily', '每日一卦', '每天一卦，同一天同一个名字看到的卦相同。把它当作今天的一句提醒。', `
  <div class="stage"><div class="row"><label class="f">你的名字或昵称（选填）<input id="dyn" maxlength="12"></label></div><div class="row" style="margin-top:10px"><button class="btn red" id="dygo">看今天的卦</button></div></div>`,
  (root, out) => {
    $('#dyn').value = store.get('nick', '');
    $('#dygo').onclick = () => {
      const nick = ($('#dyn').value || '').trim(); store.set('nick', nick);
      const r = seeded(todayStr() + '|' + nick);
      const lines = Array.from({ length: 6 }, () => (r() < 0.5 ? 1 : 0));
      const mv = [Math.floor(r() * 6)];
      const res = hexResult(lines, mv, '每日一卦');
      showResult(out, res.html.replace('<h3>', `<p class="note">${todayStr()}${nick ? ' · ' + esc(nick) : ''}</p><h3>`), { m: '每日一卦', text: `${todayStr()} ${res.text}` });
    };
  });

// ================= 龟甲骨卜 =================
view('guibu', '龟甲骨卜', '三千多年前的商代，贞人在龟甲背面钻孔、用火灼烧，正面裂出“卜”字形的纹路（兆），再根据兆纹判断吉凶，刻成甲骨文。', `${askRow()}
  <div class="stage" style="background:#2a1a10"><svg id="shell" viewBox="0 0 240 300" style="width:min(240px,64vw)">
    <defs><radialGradient id="bone" cx="45%" cy="40%"><stop offset="0" stop-color="#f3e2bf"/><stop offset="1" stop-color="#c9a76c"/></radialGradient><radialGradient id="heat"><stop offset="0" stop-color="#ffb347" stop-opacity=".9"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient></defs>
    <path d="M120 10 C190 14 222 70 222 150 C222 232 182 290 120 292 C58 290 18 232 18 150 C18 70 50 14 120 10Z" fill="url(#bone)" stroke="#8a6a3a" stroke-width="3"/>
    <path d="M120 14 V290 M30 100 H210 M24 170 H216 M40 236 H200" stroke="#a88650" stroke-width="2" fill="none" opacity=".6"/>
    <circle id="glow" cx="120" cy="150" r="60" fill="url(#heat)" opacity="0"/><g id="cracks"></g></svg>
    <p class="note" style="color:#e9cfae" id="gmsg">点“灼烧”开始</p><div class="row"><button class="btn red" id="ggo">灼烧龟甲</button></div></div>
  <style>#glow{transition:opacity .6s}#cracks path{stroke-dasharray:300;stroke-dashoffset:300;animation:crack 1.2s ease forwards}@keyframes crack{to{stroke-dashoffset:0}}</style>`,
  (root, out) => {
    bindAsk(root); let busy = false;
    $('#ggo').onclick = async () => {
      if (busy) return; busy = true; out.innerHTML = ''; $('#cracks').innerHTML = '';
      $('#glow').setAttribute('opacity', '1'); $('#gmsg').textContent = '火在龟甲背面灼烧，噼啪作响……';
      await wait(1500); $('#glow').setAttribute('opacity', '0');
      const ang = rnd(121) - 60; // 支纹与水平线的夹角：正为上扬
      const len = 50 + rnd(25), bx = 120, by = 120 + rnd(40);
      const ex = bx + Math.cos(ang * Math.PI / 180) * len, ey = by - Math.sin(ang * Math.PI / 180) * len;
      const j = () => rnd(7) - 3;
      $('#cracks').innerHTML = `<path d="M${bx} 60 L${bx + j()} 90 L${bx + j()} ${by} L${bx + j()} 200 L${bx} 236" stroke="#3a220e" stroke-width="3" fill="none"/><path d="M${bx} ${by} L${(bx + ex) / 2 + j()} ${(by + ey) / 2 + j()} L${ex} ${ey}" stroke="#3a220e" stroke-width="2.5" fill="none" style="animation-delay:.4s"/>`;
      await wait(1500);
      const res = ang > 15 ? ['吉', '上吉', '兆纹上扬，有向上之势：所问之事吉。'] : ang < -15 ? ['凶', '下', '兆纹下垂：所问之事不利，宜缓宜守。'] : ['平', '中平', '兆纹平直：事情平稳，无大吉也无大凶。'];
      $('#gmsg').textContent = `兆纹出现：支纹${ang > 0 ? '上扬' : ang < 0 ? '下垂' : '平直'} ${Math.abs(ang)}°`;
      showResult(out, `<h3>兆：${res[0]}</h3>${lvTag(res[1])}<p>${res[2]}</p><p class="note">甲骨文中的“卜”字，正是这种裂纹的样子。商代真实的判读方法已大多失传，这里按“上扬为吉、下垂为凶”的通俗说法简化。</p>`, { m: '龟甲骨卜', text: `兆纹${ang > 0 ? '上扬' : '下垂'}${Math.abs(ang)}°：${res[2]}` });
      busy = false;
    };
  });

// ================= 扑克牌占卜 =================
view('poker', '扑克牌占卜', '吉普赛人流传下来的纸牌占卜：红心看感情，方块看金钱，梅花看事业，黑桃看挑战。抽三张：过去、现在、未来。', `${askRow()}
  <div class="stage"><div class="spread" id="pksp"></div><div class="row"><button class="btn red" id="pkgo">洗牌抽三张</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    $('#pkgo').onclick = async () => {
      out.innerHTML = '';
      const deck = []; X.SUIT_P.forEach((s, si) => X.RANK_P.forEach((r, ri) => deck.push({ si, ri })));
      const cs = shuffle(deck).slice(0, 3), pos = ['过去', '现在', '未来'];
      $('#pksp').innerHTML = cs.map((c, i) => { const s = X.SUIT_P[c.si], r = X.RANK_P[c.ri], red = c.si < 2; return `<figure><button class="card" type="button"><div class="in"><div class="bk"></div><div class="fc" style="color:${red ? '#c8321f' : '#222'}"><small style="align-self:flex-start;font-size:14px">${r[0]}${s[0]}</small><b style="font-size:40px;font-family:serif">${s[0]}</b><small style="align-self:flex-end;font-size:14px;transform:rotate(180deg)">${r[0]}${s[0]}</small></div></div></button><figcaption>${pos[i]}</figcaption></figure>`; }).join('');
      for (const el of $$('#pksp .card')) { await wait(260); el.classList.add('open'); }
      await wait(700);
      const suits = cs.map(c => c.si), dom = [0, 1, 2, 3].sort((a, b) => suits.filter(x => x === b).length - suits.filter(x => x === a).length)[0];
      const html = `<h3>${cs.map(c => X.SUIT_P[c.si][1] + X.RANK_P[c.ri][0]).join(' · ')}</h3><dl class="kv">${cs.map((c, i) => `<dt>${pos[i]}</dt><dd><b>${X.SUIT_P[c.si][1]}${X.RANK_P[c.ri][0]}</b>：${X.SUIT_P[c.si][2]}方面，${X.RANK_P[c.ri][1]}</dd>`).join('')}</dl><p>${suits.filter(x => x === dom).length > 1 ? `${X.SUIT_P[dom][1]}占多数，近期的重心在${X.SUIT_P[dom][2]}。` : '四种花色分散，生活各方面都在变化，先抓住最重要的一件。'}${cs.filter(c => c.ri >= 10).length >= 2 ? '人头牌较多，身边的人会起关键作用。' : ''}</p>`;
      showResult(out, html, { m: '扑克牌占卜', text: cs.map((c, i) => `${pos[i]}：${X.SUIT_P[c.si][1]}${X.RANK_P[c.ri][0]}（${X.SUIT_P[c.si][2]}，${X.RANK_P[c.ri][1]}）`).join('\n') });
    };
  });

// ================= 生日花神 =================
view('flower', '生日花神', '中国有十二花神，每个农历月一种花；西方也有十二个月的生日花。看看你出生那个月是哪两朵花。', `
  <div class="stage"><div class="row">${bdInputs('fl', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="flgo">看我的花</button></div></div>`,
  (root, out) => {
    $('#flgo').onclick = () => {
      const v = $('#fld').value; if (!v) return; saveBd(v);
      const { y, m, d } = parseDate(v);
      const lm = hasLunar ? Math.abs(Solar.fromYmd(y, m, d).getLunar().getMonth()) : m;
      const cn = X.HUASHEN[lm - 1], cm = X.HUASHEN_MEAN[lm - 1], wf = X.BIRTHFLOWER[m - 1];
      showResult(out, `<h3>${cn} · ${wf[0]}</h3><span class="tag">农历${'正二三四五六七八九十冬腊'[lm - 1]}月花神</span><span class="tag mid">公历 ${m} 月生日花</span><dl class="kv"><dt>${cn}</dt><dd>${cm}。</dd><dt>${wf[0]}</dt><dd>花语：${wf[1]}。</dd></dl>`, { m: '生日花神', text: `花神${cn}（${cm}）；生日花${wf[0]}（${wf[1]}）` });
    };
  });

// ================= 凯尔特树历 =================
function treeOf(m, d) {
  let idx = 0;
  X.TREES.forEach((t, i) => { const [sm, sd] = t[2]; if (i > 0 && (m > sm || (m === sm && d >= sd))) idx = i; });
  if (m === 12 && d >= 24) idx = 0;
  return X.TREES[idx];
}
view('tree', '凯尔特树历', '据说古代凯尔特德鲁伊把一年分成十三个月，每个月对应一种树。这个说法是 20 世纪的作家整理出来的，但非常受欢迎。', `
  <div class="stage"><div class="row">${bdInputs('tr', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="trgo">我是什么树</button></div></div>`,
  (root, out) => {
    $('#trgo').onclick = () => {
      const v = $('#trd').value; if (!v) return; saveBd(v);
      const { m, d } = parseDate(v), t = treeOf(m, d);
      showResult(out, `<h3>${t[0]} ${t[1]}</h3><p>${t[3]}。</p><p class="note">现代流行的凯尔特树历来自诗人罗伯特·格雷夫斯 1948 年的《白色女神》，历史学家认为它并不是古凯尔特人的真实历法。</p>`, { m: '凯尔特树历', text: `凯尔特树历：${t[0]}（${t[1]}），${t[3]}` });
    };
  });

// ================= 土耳其咖啡 =================
view('coffee', '土耳其咖啡占卜', '土耳其的 Kahve falı：喝完咖啡，把杯子倒扣在小碟上、心里许个愿，等杯子凉了再翻过来，看杯壁的咖啡渣形成什么图案。碟子上的图案回答你的愿望。', `${askRow()}
  <div class="stage"><svg id="ccup" viewBox="-130 -130 260 260" style="width:min(300px,80vw)"></svg><p class="note" id="cfmsg">许个愿，然后翻杯</p><div class="row"><button class="btn red" id="cfgo">翻杯看渣</button></div></div>
  <style>#ccup.flipc{animation:flipc 1.2s ease-in-out}@keyframes flipc{50%{transform:rotateX(180deg)}}#ccup{transform-origin:center}</style>`,
  (root, out) => {
    bindAsk(root);
    const base = '<circle r="122" fill="#e9e1d4" stroke="#b9a88a" stroke-width="3"/><circle r="92" fill="#fbf7f0" stroke="#c9b89a" stroke-width="4"/><circle r="64" fill="none" stroke="#e3d6bf" stroke-dasharray="4 6"/><circle r="34" fill="none" stroke="#e3d6bf" stroke-dasharray="4 6"/>';
    $('#ccup').innerHTML = base;
    $('#cfgo').onclick = async () => {
      out.innerHTML = '';
      const c = $('#ccup'); c.classList.remove('flipc'); void c.getBoundingClientRect(); c.classList.add('flipc');
      await wait(1250); c.classList.remove('flipc');
      const syms = shuffle(X.COFFEE).slice(0, 4).map((s, i) => ({ s, ring: i === 3 ? 3 : rnd(3), ang: rnd(360) }));
      const R = [82, 52, 22, 108];
      const pic = syms.map(o => { const x = Math.cos(o.ang * Math.PI / 180) * R[o.ring], y = Math.sin(o.ang * Math.PI / 180) * R[o.ring]; return Array.from({ length: 11 }, () => `<circle cx="${x + rnd(24) - 12}" cy="${y + rnd(16) - 8}" r="${1.5 + rnd(3)}" fill="#3b2412"/>`).join('') + `<text x="${x}" y="${y + 20}" text-anchor="middle" font-size="11" fill="#3b2412">${o.s[0]}</text>`; }).join('');
      c.innerHTML = base + pic;
      const zone = ['杯沿·近期', '杯壁·不久之后', '杯底·远期', '碟子·你的愿望'];
      const html = `<h3>${esc(syms.map(o => o.s[0]).join(' · '))}</h3><dl class="kv">${syms.map(o => `<dt>${zone[o.ring]}</dt><dd><b>${o.s[0]}</b>：${o.s[1]}</dd>`).join('')}</dl><p class="note">在土耳其，看咖啡渣常是朋友间的聊天游戏，也有“自己的杯子不自己看”的习俗。土耳其咖啡文化和传统在 2013 年列入联合国教科文组织非物质文化遗产名录。</p>`;
      showResult(out, html, { m: '土耳其咖啡占卜', text: syms.map(o => `${zone[o.ring]}：${o.s[0]}（${o.s[1]}）`).join('\n') });
      $('#cfmsg').textContent = '翻开了，看看杯里有什么';
    };
  });

// ================= 血型性格 =================
const BT = ['A', 'B', 'O', 'AB'];
view('blood', '血型性格', '血型性格说在日本和韩国很流行，日本甚至有“血型书”畅销榜。选你的血型，也可以加上 TA 的。', `
  <div class="stage"><div class="row"><label class="f">我的血型<select id="bl1">${BT.map(b => `<option>${b}</option>`).join('')}</select></label><label class="f">TA 的血型（选填）<select id="bl2"><option value="">不填</option>${BT.map(b => `<option>${b}</option>`).join('')}</select></label></div>
  <div class="row" style="margin-top:10px"><button class="btn red" id="blgo">看看</button></div></div>`,
  (root, out) => {
    $('#blgo').onclick = () => {
      const a = $('#bl1').value, b = $('#bl2').value, A = X.BLOOD[a];
      const pair = b ? (a === b ? '同血型，节奏一致，也容易在同一件事上较劲。' : X.BLOOD[a][1].includes(b + ' 型') ? '民间说法里很合拍，相处轻松。' : '性格差异大一些，正好可以互补。') : '';
      const html = `<h3>${a} 型</h3><p>${A[0]}</p><dl class="kv"><dt>合拍</dt><dd>${A[1]}</dd>${b ? `<dt>${a} × ${b}</dt><dd>${pair}</dd>` : ''}</dl><p class="note">血型性格说起源于 1927 年日本学者古川竹二的论文，后来在日本大众文化中流行。大样本研究（如 Nawata, 2014，分析了日美一万多人的数据）发现血型与性格几乎没有关系。当作聊天话题就好，别拿它给人贴标签。</p>`;
      showResult(out, html, { m: '血型性格', text: `${a}型：${A[0]}${b ? ` 与${b}型：${pair}` : ''}` });
    };
  });

H.start();
}
