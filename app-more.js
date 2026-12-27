{
'use strict';
const H = window.HYL, M = window.MORE, W = window.WEST, YI = window.YI, CN = window.CN;
const { view, showResult, lvTag, seg, bindSeg, askRow, bindAsk, bdInputs, saveBd, hexResult, rnd, shuffle, esc, $, $$, wait, sleep, store, lunarOf, parseDate } = H;
const hasLunar = typeof window.Solar !== 'undefined';
const ZHI = '子丑寅卯辰巳午未申酉戌亥', GAN = '甲乙丙丁戊己庚辛壬癸';
const norm = x => ((x % 360) + 360) % 360;
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const SIGNS = W.ZODIAC.map(z => z[0]);
// 黄道顺序（白羊起）
const SIGN_ORDER = ['白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座', '天秤座', '天蝎座', '射手座', '摩羯座', '水瓶座', '双鱼座'];
const zByName = n => W.ZODIAC[SIGNS.indexOf(n)];

// 新增方法挂到首页分组
const add = (g, items) => { const grp = H.METHODS.find(x => x[0] === g); grp[2].splice(grp[2].length - (g === '热门测试' ? 2 : 0), 0, ...items); };
add('东方术数', [['ziwei', '紫', '紫微斗数', '十二宫命盘、十四主星、四化'], ['cezi', '字', '测字', '写一个字，拆字起卦'], ['fengshui', '罗', '风水罗盘', '八宅命卦、吉凶方位、九宫飞星'], ['numenergy', '码', '数字能量', '手机号、车牌的易经八星']]);
add('西方占卜', [['chart', '盘', '星盘三巨头', '太阳、月亮、上升星座'], ['astrodice', '骰', '占星骰子', '行星、星座、宫位三颗骰'], ['crystal', '晶', '水晶球', '凝视迷雾中的意象'], ['pendulum', '摆', '灵摆', '问一个是非题'], ['tea', '茶', '茶叶占卜', '英国下午茶杯底的图案']]);
add('世界各地', [['vedic', '印', '印度占星', '恒星黄道、二十七月宿、大运']]);
add('热门测试', [['palm', '掌', 'AI 看手相面相', '上传照片，AI 帮你看']]);

// ---------- 天文计算（低精度，误差约 1 度） ----------
function julian(y, m, d, hh, mi, tz) { return Date.UTC(y, m - 1, d, hh - tz, mi) / 86400000 + 2440587.5; }
function sunLon(jd) { const n = jd - 2451545, L = 280.460 + 0.9856474 * n, g = rad(357.528 + 0.9856003 * n); return norm(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)); }
function moonLon(jd) {
  const n = jd - 2451545;
  const L = 218.316 + 13.176396 * n, Mp = rad(134.963 + 13.064993 * n), Ms = rad(357.529 + 0.98560028 * n), D = rad(297.850 + 12.190749 * n), F = rad(93.272 + 13.229350 * n);
  return norm(L + 6.289 * Math.sin(Mp) + 1.274 * Math.sin(2 * D - Mp) + 0.658 * Math.sin(2 * D) + 0.214 * Math.sin(2 * Mp) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * F)
    + 0.059 * Math.sin(2 * D - 2 * Mp) + 0.057 * Math.sin(2 * D - Ms - Mp) + 0.053 * Math.sin(2 * D + Mp) + 0.046 * Math.sin(2 * D - Ms) + 0.041 * Math.sin(Mp - Ms) - 0.035 * Math.sin(D) - 0.030 * Math.sin(Mp + Ms));
}
function ascendant(jd, lon, lat) {
  const n = jd - 2451545, ramc = rad(norm(280.46061837 + 360.98564736629 * n + lon)), eps = rad(23.4393 - 0.0000004 * n);
  return norm(deg(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(rad(lat)) * Math.sin(eps)))));
}
const signOf = lon => SIGN_ORDER[Math.floor(lon / 30)];
const degIn = lon => `${Math.floor(lon % 30)}°${Math.floor((lon % 1) * 60)}′`;
function cityOpts(id) { const c = store.get('city', '北京'); return `<label class="f">出生城市<select id="${id}">${M.CITIES.map(x => `<option ${x[0] === c ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></label>`; }
function birthJD(pre) {
  const dv = $('#' + pre + 'd').value, tv = $('#' + pre + 't').value || '12:00', cn = $('#' + pre + 'c').value;
  if (!dv) return null; saveBd(dv, tv); store.set('city', cn);
  const { y, m, d } = parseDate(dv), [hh, mi] = tv.split(':').map(Number), c = M.CITIES.find(x => x[0] === cn);
  return { jd: julian(y, m, d, hh, mi, c[3]), c, y, m, d, hh, mi };
}

// ================= 紫微斗数 =================
const MOON_NEED = ['需要行动和自由发泄', '需要稳定和舒适的生活', '需要交流和新鲜信息', '需要被照顾、有个温暖的家', '需要被看见、被欣赏', '需要秩序，也需要被需要', '需要和谐与陪伴', '需要深度与百分百的信任', '需要空间和人生意义', '需要成就感和掌控感', '需要独立，也需要被理解', '需要共情与浪漫'];
const RISE_LOOK = ['直爽有朝气，行动比话快', '温和稳重，让人安心', '机灵健谈，反应很快', '亲切温柔，有亲和力', '自信耀眼，存在感强', '干净利落，细节到位', '优雅有礼，人缘好', '神秘有气场，不容易看透', '阳光爽朗，爱说爱笑', '成熟可靠，有分寸', '特别有个性，想法新奇', '柔和梦幻，带点艺术感'];
const STAR_SHORT = Object.fromEntries(Object.entries(M.ZW_STARS).map(([k, v]) => [k, v[1].split('，')[0]]));
view('ziwei', '紫微斗数', '以农历生日和出生时辰排出十二宫命盘，安十四主星与辅星、标出生年四化，看命宫主星与大限。', `
  <div class="stage"><div class="row">${bdInputs('zw', true)}<label class="f">性别<select id="zwg"><option value="1">男</option><option value="0">女</option></select></label></div>
  <div class="row" style="margin-top:10px"><button class="btn red" id="zwgo">排命盘</button></div></div>
  <style>.zwgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;margin:10px 0;font-size:12px;line-height:1.35}.zwgrid>div{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:5px;min-height:96px;text-align:left}.zwgrid .c{grid-column:2/4;grid-row:2/4;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;font-size:13px}.zwgrid b{color:var(--red2)}.zwgrid .pn{display:flex;justify-content:space-between;color:var(--mute)}.zwgrid .ming{border:2px solid var(--red)}.zwgrid em{font-style:normal;background:var(--gold);color:#4a1206;border-radius:3px;padding:0 2px;margin-left:1px}.zwgrid .aux{color:var(--mute)}</style>`,
  (root, out) => {
    $('#zwgo').onclick = () => {
      if (!hasLunar) return;
      const dv = $('#zwd').value, tv = $('#zwt').value || '12:00'; if (!dv) return; saveBd(dv, tv);
      const { y, m, d } = parseDate(dv), [hh, mi] = tv.split(':').map(Number);
      const l = Solar.fromYmdHms(y, m, d, hh, mi, 0).getLunar();
      const lm = Math.abs(l.getMonth()), ld = l.getDay(), h = l.getTimeZhiIndex(), yg = l.getYearGan(), yz = l.getYearZhi();
      const ming = (2 + lm - 1 - h + 24) % 12, shen = (2 + lm - 1 + h) % 12;
      const tigerStart = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 }[yg];
      const stemOf = b => GAN[(tigerStart + (b - 2 + 12) % 12) % 10];
      const mingGZ = stemOf(ming) + ZHI[ming];
      const nayin = LunarUtil.NAYIN[mingGZ];
      const ju = { 水: 2, 木: 3, 金: 4, 土: 5, 火: 6 }[nayin.slice(-1)];
      const juName = { 2: '水二局', 3: '木三局', 4: '金四局', 5: '土五局', 6: '火六局' }[ju];
      let x = 0; while ((ld + x) % ju) x++;
      const q = (ld + x) / ju;
      let zi = (2 + q - 1) % 12; zi = x % 2 ? (zi - x + 24) % 12 : (zi + x) % 12;
      const tf = (4 - zi + 12) % 12;
      const pos = {};
      const put = (b, s) => { { const k = (b + 120) % 12; if (!pos[k]) pos[k] = []; pos[k].push(s); } };
      [['紫微', 0], ['天机', -1], ['太阳', -3], ['武曲', -4], ['天同', -5], ['廉贞', -8]].forEach(([s, o]) => put(zi + o, s));
      [['天府', 0], ['太阴', 1], ['贪狼', 2], ['巨门', 3], ['天相', 4], ['天梁', 5], ['七杀', 6], ['破军', 10]].forEach(([s, o]) => put(tf + o, s));
      const aux = {};
      const putA = (b, s) => { { const k = (b + 120) % 12; if (!aux[k]) aux[k] = []; aux[k].push(s); } };
      putA(10 - h, '文昌'); putA(4 + h, '文曲'); putA(4 + lm - 1, '左辅'); putA(10 - (lm - 1), '右弼');
      const hua = {}; M.SIHUA[yg].forEach((s, i) => { hua[s] = '禄权科忌'[i]; });
      const forward = (GAN.indexOf(yg) % 2 === 0) === ($('#zwg').value === '1');
      const pal = {}; M.ZW_PALACES.forEach((p, i) => { pal[(ming - i + 12) % 12] = p; });
      const daxian = {}; for (let i = 0; i < 12; i++) { const b = (ming + (forward ? i : -i) + 12) % 12; daxian[b] = `${ju + i * 10}-${ju + i * 10 + 9}`; }
      const starTxt = s => `${s}${hua[s] ? `<em>${hua[s]}</em>` : ''}`;
      const cell = b => `<div class="${b === ming ? 'ming' : ''}"><div class="pn"><span>${stemOf(b)}${ZHI[b]}</span><span>${daxian[b]}</span></div><b>${pal[b]}${b === shen ? '·身' : ''}</b><br>${(pos[b] || []).map(starTxt).join(' ')}<div class="aux">${(aux[b] || []).map(starTxt).join(' ')}</div></div>`;
      const layout = [5, 6, 7, 8, 4, 'c', 9, 3, 10, 2, 1, 0, 11];
      const grid = layout.map(b => b === 'c' ? `<div class="c"><b style="font-size:18px">${juName}</b>${esc(l.getYearInGanZhi())}年 ${esc(l.getMonthInChinese())}月${esc(l.getDayInChinese())} ${ZHI[h]}时<br>命宫 ${mingGZ}（${esc(nayin)}）<br>${forward ? '大限顺行' : '大限逆行'}</div>` : cell(b)).join('');
      const opp = (ming + 6) % 12;
      const mingStars = pos[ming]?.length ? pos[ming] : pos[opp] || [];
      const borrowed = !pos[ming]?.length;
      const desc = p => { const b = Object.keys(pal).find(k => pal[k] === p); const st = pos[b] || pos[(+b + 6) % 12] || []; return st.length ? `${st.join('、')}（${st.map(s => STAR_SHORT[s]).join('；')}）` : '无主星'; };
      const html = `<h3>${esc(mingStars.join('·') || '命无正曜')}坐命</h3><span class="tag">${juName}</span><span class="tag mid">命宫 ${pal[ming]} ${mingGZ}</span><span class="tag low">身宫在${pal[shen]}</span>
        <div class="zwgrid">${grid}</div>
        <dl class="kv"><dt>命宫</dt><dd>${borrowed ? '命宫无主星，借对宫迁移宫的星来看：' : ''}${mingStars.map(s => `<b>${s}</b>（${M.ZW_STARS[s][0]}）${M.ZW_STARS[s][1]}`).join('<br>') || '—'}</dd>
        <dt>夫妻宫</dt><dd>${desc('夫妻')}</dd><dt>财帛宫</dt><dd>${desc('财帛')}</dd><dt>官禄宫</dt><dd>${desc('官禄')}</dd>
        <dt>生年四化</dt><dd>${yg}干：${M.SIHUA[yg].map((s, i) => `${s}化${'禄权科忌'[i]}`).join('、')}</dd></dl>
        <p class="note">本盘安了十四主星和文昌、文曲、左辅、右弼四颗辅星，未安煞星和小星；闰月按本月计。紫微斗数相传为陈抟所创，流派众多，这里按最常见的三合派安星法。</p>`;
      showResult(out, html, { m: '紫微斗数', text: `${juName}，命宫${mingGZ}，${borrowed ? '命无正曜借迁移宫' : ''}${mingStars.join('、')}坐命；夫妻宫${desc('夫妻')}；财帛宫${desc('财帛')}；官禄宫${desc('官禄')}；生年四化 ${M.SIHUA[yg].map((s, i) => s + '化' + '禄权科忌'[i]).join(' ')}` });
    };
  });

// ================= 星盘三巨头 =================
view('chart', '星盘三巨头', '太阳星座代表你想成为的样子，月亮星座代表内心的情绪需要，上升星座是别人对你的第一印象。上升需要准确的出生时间和地点。', `
  <div class="stage"><div class="row">${bdInputs('ch', true)}${cityOpts('chc')}</div><div class="row" style="margin-top:10px"><button class="btn red" id="chgo">计算星盘</button></div></div>`,
  (root, out) => {
    $('#chgo').onclick = () => {
      const b = birthJD('ch'); if (!b) return;
      const s = sunLon(b.jd), mo = moonLon(b.jd), as = ascendant(b.jd, b.c[1], b.c[2]);
      const ss = signOf(s), ms = signOf(mo), rs = signOf(as);
      const mi = SIGN_ORDER.indexOf(ms), ri = SIGN_ORDER.indexOf(rs);
      const html = `<h3>${ss[0]}日 · ${ms[0]}月 · ${rs[0]}升</h3><span class="tag">${b.c[0]}</span>
        <dl class="kv"><dt>☉ 太阳</dt><dd><b>${ss}</b> ${degIn(s)}：${esc(zByName(ss)[5])}。</dd><dt>☽ 月亮</dt><dd><b>${ms}</b> ${degIn(mo)}：内心${MOON_NEED[mi]}。</dd><dt>ASC 上升</dt><dd><b>${rs}</b> ${degIn(as)}：给人的第一印象${RISE_LOOK[ri]}。</dd></dl>
        <div class="bars">${[['火', ['白羊座', '狮子座', '射手座']], ['土', ['金牛座', '处女座', '摩羯座']], ['风', ['双子座', '天秤座', '水瓶座']], ['水', ['巨蟹座', '天蝎座', '双鱼座']]].map(([e, list]) => { const n = [ss, ms, rs].filter(x => list.includes(x)).length; return `<div><span>${e}象</span><s><i style="width:${n / 3 * 100}%"></i></s><span>${n}</span></div>`; }).join('')}</div>
        <p class="note">按出生城市的标准时区计算，未处理夏令时（中国 1986–1991 年夏季曾实行夏令时，那几年夏天出生请把时间减 1 小时）。行星位置用简化天文公式，误差约 1 度，星座交界附近出生的人结果可能偏一个星座。</p>`;
      showResult(out, html, { m: '星盘三巨头', text: `太阳${ss}、月亮${ms}、上升${rs}。内心${MOON_NEED[mi]}；第一印象${RISE_LOOK[ri]}。` });
    };
  });

// ================= 印度占星 =================
const DASHA = [['计都', 7], ['金星', 20], ['太阳', 6], ['月亮', 10], ['火星', 7], ['罗睺', 18], ['木星', 16], ['土星', 19], ['水星', 17]];
view('vedic', '印度占星', '吠陀占星（Jyotish）用恒星黄道，比西方星座约早 24 度。最重要的是月亮落在二十七宿中的哪一宿，它决定了人生的“大运”顺序。', `
  <div class="stage"><div class="row">${bdInputs('vd', true)}${cityOpts('vdc')}</div><div class="row" style="margin-top:10px"><button class="btn red" id="vdgo">查我的月宿</button></div></div>`,
  (root, out) => {
    $('#vdgo').onclick = () => {
      const b = birthJD('vd'); if (!b) return;
      const ayan = 23.853 + 0.013969 * (b.y - 2000 + (b.m - 1) / 12);
      const mo = norm(moonLon(b.jd) - ayan), su = norm(sunLon(b.jd) - ayan), as = norm(ascendant(b.jd, b.c[1], b.c[2]) - ayan);
      const span = 360 / 27, ni = Math.floor(mo / span), pada = Math.floor((mo % span) / (span / 4)) + 1, nk = M.NAKSHATRA[ni];
      const lordIdx = ni % 9, frac = 1 - (mo % span) / span;
      let age = DASHA[lordIdx][1] * frac; const seq = [`${DASHA[lordIdx][0]}大运（出生时剩约 ${age.toFixed(1)} 年）`];
      for (let k = 1; k < 5; k++) { const dd = DASHA[(lordIdx + k) % 9]; seq.push(`${dd[0]} ${Math.round(age)}–${Math.round(age + dd[1])} 岁`); age += dd[1]; }
      const html = `<h3>${esc(nk[1])}宿 · ${esc(nk[0])}</h3><span class="tag">第 ${ni + 1} 宿 第 ${pada} 足</span><span class="tag mid">宿主 ${esc(nk[2])}</span>
        <dl class="kv"><dt>月宿特质</dt><dd>${esc(nk[3])}</dd><dt>月亮星座</dt><dd>${M.RASHI[Math.floor(mo / 30)]}（印度占星最看重月亮）</dd><dt>太阳星座</dt><dd>${M.RASHI[Math.floor(su / 30)]}</dd><dt>上升</dt><dd>${M.RASHI[Math.floor(as / 30)]}</dd><dt>大运顺序</dt><dd>${seq.join('；')}</dd></dl>
        <p class="note">岁差修正采用 Lahiri 值（约 ${ayan.toFixed(2)}°）。大运即 Vimshottari 系统，九颗星轮流主事，一轮 120 年。</p>`;
      showResult(out, html, { m: '印度占星', text: `月宿 ${nk[1]}（${nk[0]}）第${pada}足，宿主${nk[2]}，特质：${nk[3]}；月亮星座 ${M.RASHI[Math.floor(mo / 30)]}；大运 ${seq.join('；')}` });
    };
  });

// ================= 风水罗盘 =================
const KUA_DIR = {
  1: ['东南', '东', '南', '北', '西', '西北', '东北', '西南'], 2: ['东北', '西', '西北', '西南', '东', '南', '东南', '北'],
  3: ['南', '北', '东南', '东', '西南', '东北', '西北', '西'], 4: ['北', '南', '东', '东南', '西北', '西', '西南', '东北'],
  6: ['西', '东北', '西南', '西北', '东南', '北', '东', '南'], 7: ['西北', '西南', '东北', '西', '北', '东南', '南', '东'],
  8: ['西南', '西北', '西', '东北', '南', '东', '北', '东南'], 9: ['东', '东南', '北', '南', '东北', '西南', '西', '西北'],
};
const DIR_NAMES = ['生气', '天医', '延年', '伏位', '祸害', '六煞', '五鬼', '绝命'];
const DIR_MEAN = { 生气: '最旺，利事业财运、人缘', 天医: '利健康与贵人', 延年: '利感情婚姻、人际和睦', 伏位: '利稳定、读书静心', 祸害: '易口舌小病', 六煞: '易桃花纠纷、烦躁', 五鬼: '易意外破财', 绝命: '最凶，宜放杂物' };
const DIR_ANGLE = { 北: 0, 东北: 45, 东: 90, 东南: 135, 南: 180, 西南: 225, 西: 270, 西北: 315 };
const SHAN24 = '子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬';
const STAR9 = [null, ['一白', '贪狼', '吉', '桃花、人缘、文昌'], ['二黑', '巨门', '凶', '病符，注意健康'], ['三碧', '禄存', '凶', '是非口舌'], ['四绿', '文曲', '吉', '文昌，利读书考试'], ['五黄', '廉贞', '凶', '五黄煞，宜静不宜动'], ['六白', '武曲', '吉', '偏财、贵人'], ['七赤', '破军', '凶', '防盗防小人'], ['八白', '左辅', '吉', '正财、置业'], ['九紫', '右弼', '吉', '喜庆、姻缘']];
function kuaOf(Y, male) {
  let r = String(Y % 100).split('').reduce((s, x) => s + +x, 0); while (r > 9) r = String(r).split('').reduce((s, x) => s + +x, 0);
  let k = male ? (Y < 2000 ? 10 - r : 9 - r) : (Y < 2000 ? 5 + r : 6 + r);
  while (k > 9) k -= 9; if (k <= 0) k += 9;
  if (k === 5) k = male ? 2 : 8;
  return k;
}
view('fengshui', '风水罗盘', '按出生年和性别算出八宅命卦，分东四命、西四命，得到四个吉方和四个凶方；再看今年的九宫飞星。可以打开手机朝向，让罗盘跟着转。', `
  <div class="stage"><div class="row">${bdInputs('fs', false)}<label class="f">性别<select id="fsg"><option value="1">男</option><option value="0">女</option></select></label></div>
  <div class="row" style="margin-top:10px"><button class="btn red" id="fsgo">看我的方位</button><button class="btn ghost sm" id="fsor">用手机朝向</button></div>
  <svg id="dial" viewBox="-130 -130 260 260" style="width:min(300px,80vw);margin-top:12px"></svg><p class="note" id="fsmsg"></p></div>`,
  (root, out) => {
    let marks = {};
    const drawDial = () => {
      const ring = [...SHAN24].map((c, i) => { const a = i * 15; return `<text class="t" transform="rotate(${a}) translate(0,-108)" text-anchor="middle" font-size="11" fill="currentColor">${c}</text>`; }).join('');
      const sect = Object.entries(DIR_ANGLE).map(([n, a]) => { const mk = marks[n]; const good = mk && DIR_NAMES.indexOf(mk) < 4; const col = !mk ? 'var(--line)' : good ? '#c8321f' : '#5a5450';
        const p = (r, t) => [Math.sin(rad(t)) * r, -Math.cos(rad(t)) * r];
        const [x1, y1] = p(96, a - 22.5), [x2, y2] = p(96, a + 22.5), [x3, y3] = p(40, a + 22.5), [x4, y4] = p(40, a - 22.5);
        const [tx, ty] = p(70, a);
        return `<path d="M${x1} ${y1} A96 96 0 0 1 ${x2} ${y2} L${x3} ${y3} A40 40 0 0 0 ${x4} ${y4}Z" fill="${col}" stroke="var(--bg)" stroke-width="2"/><text x="${tx}" y="${ty - 4}" text-anchor="middle" font-size="12" fill="${mk ? '#fff3d6' : 'currentColor'}">${n}</text><text x="${tx}" y="${ty + 12}" text-anchor="middle" font-size="11" fill="${mk ? '#ffe7a3' : 'currentColor'}">${mk || ''}</text>`; }).join('');
      $('#dial').innerHTML = `<g id="rot"><circle r="124" fill="#7d120d"/><circle r="100" fill="var(--paper)"/><g style="color:#ffe7a3">${ring}</g>${sect}<circle r="36" fill="var(--paper)" stroke="#e7b54a" stroke-width="3"/><path d="M0 -30 L7 0 L0 30 L-7 0Z" fill="#b4231b"/><path d="M0 -30 L7 0 L-7 0Z" fill="#e7b54a"/></g>`;
    };
    drawDial();
    $('#fsgo').onclick = () => {
      const v = $('#fsd').value; if (!v) return; saveBd(v);
      const { y, m, d } = parseDate(v);
      let Y = y;
      if (hasLunar) { const gz = Solar.fromYmd(y, m, d).getLunar().getYearInGanZhiByLiChun(); if (gz !== GAN[(y - 4) % 10] + ZHI[(y - 4) % 12]) Y = y - 1; }
      const male = $('#fsg').value === '1', k = kuaOf(Y, male);
      const east = [1, 3, 4, 9].includes(k);
      marks = {}; KUA_DIR[k].forEach((dir, i) => { marks[dir] = DIR_NAMES[i]; });
      drawDial();
      let fly = '';
      if (hasLunar) {
        const ns = Solar.fromDate(new Date()).getLunar().getYearNineStar().getNumber();
        const c = parseInt('一二三四五六七八九'.indexOf(ns) + 1 || ns, 10);
        const order = ['中', '西北', '西', '东北', '南', '北', '西南', '东', '东南'];
        const at = {}; order.forEach((p, i) => { at[p] = ((c - 1 + i) % 9) + 1; });
        const g = [['东南', '南', '西南'], ['东', '中', '西'], ['东北', '北', '西北']];
        fly = `<p><b>${new Date().getFullYear()} 年九宫飞星</b>（上南下北）</p><div class="scroll"><table class="zg">${g.map(r => `<tr>${r.map(p => { const st = STAR9[at[p]]; return `<td style="color:${st[2] === '吉' ? 'var(--red2)' : 'var(--mute)'}"><b>${p}</b><br>${st[0]}${st[1]}<br><small>${st[3]}</small></td>`; }).join('')}</tr>`).join('')}</table></div>`;
      }
      const html = `<h3>命卦 ${YI.GUA8[[0, 6, 8, 4, 5, 0, 1, 2, 7, 3][k]].n}${k}</h3><span class="tag">${east ? '东四命' : '西四命'}</span><span class="tag mid">${Y} 年生（以立春为界）</span>
        <dl class="kv">${KUA_DIR[k].map((dir, i) => `<dt>${DIR_NAMES[i]}</dt><dd><b>${dir}</b>：${DIR_MEAN[DIR_NAMES[i]]}</dd>`).join('')}</dl>
        <p>床头、书桌、大门宜朝向或位于<b>${KUA_DIR[k].slice(0, 2).join('、')}</b>。</p>${fly}
        <p class="note">八宅风水以命卦配宅卦。环境心理学的研究提醒我们：采光、通风、整洁和私密感对情绪的影响是实实在在的，调整方位时这些也一起照顾到。</p>`;
      showResult(out, html, { m: '风水罗盘', text: `命卦${k}（${east ? '东四命' : '西四命'}），吉方：${KUA_DIR[k].slice(0, 4).map((x, i) => DIR_NAMES[i] + x).join(' ')}；凶方：${KUA_DIR[k].slice(4).map((x, i) => DIR_NAMES[i + 4] + x).join(' ')}` });
    };
    $('#fsor').onclick = async () => {
      try { if (typeof DeviceOrientationEvent?.requestPermission === 'function') await DeviceOrientationEvent.requestPermission(); } catch {}
      let got = false;
      const on = e => { const hd = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (hd == null) return; got = true; $('#rot')?.setAttribute('transform', `rotate(${-hd})`); $('#fsmsg').textContent = `朝向 ${Math.round(hd)}°`; };
      addEventListener('deviceorientationabsolute', on); addEventListener('deviceorientation', on);
      await sleep(1500);
      if (!got) { removeEventListener('deviceorientationabsolute', on); removeEventListener('deviceorientation', on); $('#fsor').classList.add('hidden'); $('#fsmsg').textContent = '这里读不到手机朝向，罗盘按上北下南显示。'; }
    };
  });

// ================= 数字能量 =================
view('numenergy', '数字能量', '把手机号、车牌或门牌的数字两两相连，对照易经八星（天医、生气、延年、伏位为吉，绝命、五鬼、六煞、祸害为凶）。号码只在你的浏览器里计算，不会保存。', `
  <div class="stage"><div class="row"><label class="f" style="flex-basis:100%">号码<input id="neq" inputmode="numeric" maxlength="20" placeholder="例如 13812345678"></label></div><div class="row" style="margin-top:10px"><button class="btn red" id="nego">测能量</button></div></div>`,
  (root, out) => {
    $('#nego').onclick = () => {
      const raw = ($('#neq').value || '').replace(/\D/g, ''); if (raw.length < 2) return;
      const ds = raw.replace(/[05]/g, '');
      const pairs = []; for (let i = 0; i + 1 < ds.length; i++) pairs.push(ds[i] + ds[i + 1]);
      const cnt = {}; pairs.forEach(p => { const s = M.PAIR[p]; cnt[s] = (cnt[s] || 0) + 1; });
      const good = pairs.filter(p => M.STAR8[M.PAIR[p]]?.[1] === '吉').length, bad = pairs.filter(p => M.STAR8[M.PAIR[p]]?.[1] === '凶').length;
      const score = pairs.length ? Math.round(50 + 50 * (good - bad) / pairs.length) : 60;
      const last = pairs.length ? M.PAIR[pairs[pairs.length - 1]] : '';
      const masked = raw.length > 6 ? raw.slice(0, 3) + '*'.repeat(raw.length - 7) + raw.slice(-4) : raw;
      const html = `<h3>能量 ${score} 分</h3>${lvTag(score >= 70 ? '上吉' : score >= 50 ? '中平' : '下')}
        <p style="line-height:2">${pairs.map(p => { const s = M.PAIR[p], g = M.STAR8[s]?.[1]; return `<span class="tag ${g === '吉' ? '' : g === '平' ? 'mid' : 'low'}">${p} ${s || ''}</span>`; }).join(' ')}</p>
        <dl class="kv">${Object.entries(cnt).map(([s, n]) => `<dt>${s} ×${n}</dt><dd>${M.STAR8[s]?.[2] || ''}</dd>`).join('')}<dt>尾数</dt><dd>${last ? `最后一组是${last}，传统说法里尾部磁场影响最大。` : '—'}</dd></dl>
        <p class="note">${raw !== ds ? '号码里的 0 和 5 在这套说法里不单独成星（0 为隐、5 为显），这里先去掉再配对。' : ''}“数字能量”是近年流行的说法，借用了八宅的八星名称，没有科学依据，换号前不必太当真。</p>`;
      showResult(out, html, { m: '数字能量', text: `号码 ${masked}：${score} 分，${Object.entries(cnt).map(([s, n]) => s + n + '组').join('、')}` });
    };
  });

// ================= 测字 =================
view('cezi', '测字', '心里想着问题，随手写下一个字。按笔画与声音推五行，并以笔画加时辰起卦。', `${askRow()}
  <div class="stage"><div class="row"><label class="f">写一个汉字<input id="czq" maxlength="1" value="福" style="font-size:28px;text-align:center"></label></div><div class="row" style="margin-top:10px"><button class="btn red" id="czgo">测字</button></div></div>`,
  (root, out) => {
    bindAsk(root);
    $('#czgo').onclick = () => {
      const c = [...($('#czq').value || '').trim()][0]; if (!c || !/[\u3400-\u9fff]/.test(c)) { out.innerHTML = '<p class="note">请写一个汉字。</p>'; return; }
      const sk = H.strokeOf(c), py = H.pyOf(c), yx = CN.yinXing(py.ini), wx = CN.weiXing(sk);
      const l = lunarOf(new Date()), hIdx = l ? l.getTimeZhiIndex() + 1 : 1;
      const up = sk % 8 || 8, lo = (sk + hIdx) % 8 || 8, mvLine = ((sk + hIdx) % 6 || 6) - 1;
      const lines = YI.linesOf(YI.get(up, lo));
      const r = hexResult(lines, [mvLine], '测字', `<dl class="kv"><dt>字</dt><dd style="font-size:40px;line-height:1.2">${esc(c)}</dd><dt>笔画</dt><dd>${sk} 画，尾数属${wx}</dd><dt>读音</dt><dd>${esc(py.py)}，${yx[0]}属${yx[1]}</dd><dt>起卦</dt><dd>笔画 ${sk} 定上卦 ${YI.GUA8[up].n}，加时辰数 ${hIdx} 定下卦 ${YI.GUA8[lo].n}，动爻第 ${mvLine + 1} 爻</dd></dl><p class="note">传统测字还讲究拆字、增减笔画、看字形的象，点“AI 深度解读”可以让解签师帮你拆这个字。</p>`);
      showResult(out, r.html, { m: '测字', text: `所测之字“${c}”，${sk}画，读音${py.py}。${r.text}` });
    };
  });

// ================= 占星骰子 =================
view('astrodice', '占星骰子', '三颗十二面骰：行星骰代表“什么能量”，星座骰代表“以什么方式”，宫位骰代表“在哪个领域”。', `${askRow()}
  <div class="stage"><div class="row" id="adice" style="gap:14px;min-height:110px"></div><div class="row"><button class="btn red" id="adgo">掷骰</button></div></div>
  <style>.die{width:96px;height:96px;border-radius:22px;background:var(--red);color:#fff3d6;display:grid;place-items:center;font-weight:600;font-size:17px;box-shadow:0 4px 0 #6d0e09;padding:6px;text-align:center}.die.roll{animation:dieroll .9s ease}@keyframes dieroll{30%{transform:translateY(-40px) rotate(160deg)}70%{transform:translateY(0) rotate(320deg)}100%{transform:rotate(360deg)}}.die small{display:block;font-size:12px;color:#ffe2b8}</style>`,
  (root, out) => {
    bindAsk(root);
    const show = (a, b, c) => { $('#adice').innerHTML = [[M.PLANETS[a][0], '行星'], [SIGN_ORDER[b], '星座'], [`第${c + 1}宫`, '宫位']].map(x => `<div class="die roll">${x[0]}<small>${x[1]}</small></div>`).join(''); };
    show(0, 0, 0); $$('.die').forEach(d => d.classList.remove('roll'));
    $('#adgo').onclick = async () => {
      out.innerHTML = '';
      const a = rnd(12), b = rnd(12), c = rnd(12);
      show(a, b, c); await wait(950);
      const p = M.PLANETS[a], z = zByName(SIGN_ORDER[b]);
      const html = `<h3>${p[0]} · ${SIGN_ORDER[b]} · 第${c + 1}宫</h3><p class="poem" style="font-size:17px">“${p[1].split('、')[0]}”的能量，会以“${z[5].split('、')[0]}”的方式，出现在“${M.HOUSES[c]}”这件事上。</p><dl class="kv"><dt>${p[0]}</dt><dd>${p[1]}</dd><dt>${SIGN_ORDER[b]}</dt><dd>${z[5]}</dd><dt>第${c + 1}宫</dt><dd>${M.HOUSES[c]}</dd></dl>`;
      showResult(out, html, { m: '占星骰子', text: `${p[0]}（${p[1]}）+ ${SIGN_ORDER[b]}（${z[5]}）+ 第${c + 1}宫（${M.HOUSES[c]}）` });
    };
  });

// ================= 水晶球 =================
view('crystal', '水晶球', '深呼吸，盯着水晶球中心，想着你的问题，然后点一下。', `${askRow()}
  <div class="stage" style="background:#1a0d22"><svg id="ball" viewBox="0 0 240 260" style="width:min(260px,70vw);cursor:pointer" role="img" aria-label="水晶球">
    <defs><radialGradient id="glass" cx="40%" cy="35%"><stop offset="0" stop-color="#e9e4ff"/><stop offset=".5" stop-color="#7a6cc4"/><stop offset="1" stop-color="#2a1e5a"/></radialGradient>
    <radialGradient id="mist" cx="50%" cy="50%"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
    <path d="M60 220 L180 220 L196 250 L44 250Z" fill="#8a5a24"/><rect x="40" y="246" width="160" height="10" rx="4" fill="#5a3a14"/>
    <circle cx="120" cy="116" r="100" fill="url(#glass)"/>
    <g id="mists"><ellipse cx="90" cy="120" rx="50" ry="26" fill="url(#mist)"/><ellipse cx="150" cy="100" rx="44" ry="22" fill="url(#mist)"/><ellipse cx="120" cy="150" rx="56" ry="20" fill="url(#mist)"/></g>
    <text id="vision" x="120" y="124" text-anchor="middle" font-size="20" fill="#fff8dc" font-family="Ma Shan Zheng, serif" opacity="0"></text>
    <ellipse cx="84" cy="66" rx="22" ry="12" fill="#ffffff" opacity=".45" transform="rotate(-30 84 66)"/></svg>
    <p class="note" style="color:#d9cfff" id="cmsg">点水晶球</p></div>
  <style>#mists{transform-origin:120px 116px}#mists.swirl{animation:swirl 2.4s ease-in-out}@keyframes swirl{50%{transform:rotate(200deg) scale(1.25)}100%{transform:rotate(360deg) scale(.6);opacity:.2}}#vision{transition:opacity 1s}</style>`,
  (root, out) => {
    bindAsk(root); let busy = false;
    $('#ball').onclick = async () => {
      if (busy) return; busy = true; out.innerHTML = '';
      const v = M.CRYSTAL[rnd(M.CRYSTAL.length)];
      const mi = $('#mists'); mi.classList.remove('swirl'); void mi.getBoundingClientRect(); mi.classList.add('swirl');
      $('#vision').setAttribute('opacity', '0'); $('#cmsg').textContent = '迷雾翻涌……';
      await wait(2300);
      $('#vision').textContent = v[0]; $('#vision').setAttribute('opacity', '1'); $('#cmsg').textContent = '看见了……';
      await wait(800); mi.classList.remove('swirl');
      showResult(out, `<h3>${esc(v[0])}</h3><p>${esc(v[1])}</p><p class="note">凝视水晶球时，大脑会在模糊的图案里“看见”东西，这叫空想性错视（pareidolia）。古人借它静心，你也可以借它听听自己心里的答案。</p>`, { m: '水晶球', text: `水晶球中看见${v[0]}：${v[1]}` });
      busy = false;
    };
  });

// ================= 灵摆 =================
view('pendulum', '灵摆', '只问能用“是”或“否”回答的问题。握住链子，让手保持静止，看灵摆怎么摆。前后摆是“是”，左右摆是“否”，画圈是“还没定”。', `${askRow()}
  <div class="stage"><svg viewBox="-110 -110 220 220" style="width:min(280px,76vw)">
    <circle r="100" fill="var(--bg)" stroke="var(--line)" stroke-width="2"/><line x1="0" y1="-92" x2="0" y2="92" stroke="var(--line)" stroke-width="2"/><line x1="-92" y1="0" x2="92" y2="0" stroke="var(--line)" stroke-width="2"/>
    <text y="-74" text-anchor="middle" font-size="18" fill="var(--red2)">是</text><text y="86" text-anchor="middle" font-size="18" fill="var(--red2)">是</text>
    <text x="-74" y="6" text-anchor="middle" font-size="18" fill="currentColor">否</text><text x="74" y="6" text-anchor="middle" font-size="18" fill="currentColor">否</text>
    <g id="bob"><circle r="14" fill="#7a6cc4" stroke="#e9e4ff" stroke-width="3"/><circle r="5" cx="-4" cy="-4" fill="#fff" opacity=".6"/></g></svg>
    <p class="note" id="pmsg"></p><div class="row"><button class="btn red" id="pgo">开始</button></div></div>
  <style>#bob.y{animation:py .9s ease-in-out infinite alternate}#bob.x{animation:px .9s ease-in-out infinite alternate}#bob.cw{animation:pcw 1.6s linear infinite}#bob.ccw{animation:pcw 1.6s linear infinite reverse}#bob.wob{animation:pwob .35s ease-in-out infinite alternate}
  @keyframes py{from{transform:translateY(-62px)}to{transform:translateY(62px)}}@keyframes px{from{transform:translateX(-62px)}to{transform:translateX(62px)}}@keyframes pcw{from{transform:rotate(0) translateX(55px)}to{transform:rotate(360deg) translateX(55px)}}@keyframes pwob{from{transform:translate(-8px,6px)}to{transform:translate(8px,-6px)}}</style>`,
  (root, out) => {
    bindAsk(root); let busy = false;
    $('#pgo').onclick = async () => {
      if (busy) return; busy = true; out.innerHTML = '';
      const b = $('#bob'); b.setAttribute('class', 'wob'); $('#pmsg').textContent = '灵摆开始晃动……';
      await wait(2000);
      const r = rnd(10); const res = r < 4 ? ['y', '是', '灵摆前后摆动：答案倾向于“是”。'] : r < 8 ? ['x', '否', '灵摆左右摆动：答案倾向于“否”。'] : r < 9 ? ['cw', '很可能', '灵摆顺时针画圈：事情正在往好的方向走。'] : ['ccw', '还没定', '灵摆逆时针画圈：时机未到，过段时间再问。'];
      b.setAttribute('class', res[0]); $('#pmsg').textContent = res[2];
      await wait(2200); b.setAttribute('class', '');
      showResult(out, `<h3>${res[1]}</h3><p>${res[2]}</p><p class="note">真实握灵摆时，它会随你自己察觉不到的细微肌肉动作摆动，心理学叫“意念动作效应”（ideomotor effect，Carpenter 1852 年提出）。所以灵摆常被当作倾听自己潜意识倾向的工具。</p>`, { m: '灵摆', text: `灵摆答案：${res[1]}。${res[2]}` });
      busy = false;
    };
  });

// ================= 茶叶占卜 =================
view('tea', '茶叶占卜', '英国传统的 tasseography：喝完茶，留一点茶底，转杯三圈后倒扣，再看茶叶在杯中形成的图案。靠近杯沿说的是近期，杯底说的是远期。', `${askRow()}
  <div class="stage"><svg id="cup" viewBox="-130 -130 260 260" style="width:min(300px,80vw)"></svg><p class="note" id="tmsg2">点“转杯”开始</p><div class="row"><button class="btn red" id="teago">转杯三圈</button></div></div>
  <style>#cup.spin{animation:cupspin 1.2s ease-in-out}@keyframes cupspin{to{transform:rotate(1080deg)}}#cup{transform-origin:center}</style>`,
  (root, out) => {
    bindAsk(root);
    const base = '<circle r="112" fill="#f5efe4" stroke="#c9b89a" stroke-width="4"/><circle r="86" fill="none" stroke="#e3d6bf" stroke-dasharray="4 6"/><circle r="48" fill="none" stroke="#e3d6bf" stroke-dasharray="4 6"/><path d="M112 -20 q36 0 36 20 q0 20 -36 20" fill="none" stroke="#c9b89a" stroke-width="10"/>';
    $('#cup').innerHTML = base;
    $('#teago').onclick = async () => {
      out.innerHTML = '';
      const cup = $('#cup'); cup.classList.remove('spin'); void cup.getBoundingClientRect(); cup.classList.add('spin');
      await wait(1250); cup.classList.remove('spin');
      const n = 3 + rnd(3);
      const syms = shuffle(M.TEA).slice(0, n).map(s => { const ring = rnd(3), ang = rnd(360); return { s, ring, ang, r: [98, 68, 26][ring] }; });
      const dots = syms.map(o => { const x = Math.cos(rad(o.ang)) * o.r, y = Math.sin(rad(o.ang)) * o.r; const specks = Array.from({ length: 9 }, () => `<circle cx="${x + rnd(22) - 11}" cy="${y + rnd(16) - 8}" r="${1.5 + rnd(3)}" fill="#5b3a1a"/>`).join(''); return `${specks}<text x="${x}" y="${y + 22}" text-anchor="middle" font-size="12" fill="#5b3a1a">${o.s[0]}</text>`; }).join('');
      cup.innerHTML = base + dots;
      $('#tmsg2').textContent = `杯中看出 ${n} 个图案`;
      const zone = ['杯沿·近期', '杯壁·不久之后', '杯底·远期'];
      const nearHandle = o => o.ang > 330 || o.ang < 30;
      syms.sort((a, b) => a.ring - b.ring);
      const html = `<h3>${esc(syms.map(o => o.s[0]).join(' · '))}</h3><dl class="kv">${syms.map(o => `<dt>${zone[o.ring]}</dt><dd><b>${o.s[0]}</b>：${o.s[1]}${nearHandle(o) ? '（靠近杯把，和你自己关系最密切）' : ''}</dd>`).join('')}</dl><p class="note">茶叶占卜 17 世纪随茶叶传入欧洲后流行起来。</p>`;
      showResult(out, html, { m: '茶叶占卜', text: syms.map(o => `${zone[o.ring]}：${o.s[0]}（${o.s[1]}）`).join('\n') });
    };
  });

// ================= AI 看手相面相 =================
view('palm', 'AI 看手相面相', '上传一张清晰的手掌或正脸照片，AI 解签师会按传统手相、面相的说法给你一份趣味解读。照片只用于这一次解读，不会保存在页面里。', `
  ${seg('pk', [['palm', '看手相'], ['face', '看面相']], 'palm')}
  <div class="stage"><input type="file" id="pimg" accept="image/*" style="display:none"><button class="btn ghost" id="ppick">选择照片</button>
  <div><img id="pprev" alt="" style="max-width:220px;max-height:260px;border-radius:12px;margin-top:10px;display:none"></div>
  <p class="note" id="phint">手相：摊开手掌（男左女右，或用惯用手），光线均匀，掌纹清楚。</p>
  <div class="row"><button class="btn red" id="pgo2" disabled>开始解读</button></div></div>`,
  (root, out) => {
    let kind = 'palm', blob = null;
    bindSeg(root, 'pk', v => { kind = v; $('#phint').textContent = v === 'palm' ? '手相：摊开手掌（男左女右，或用惯用手），光线均匀，掌纹清楚。' : '面相：正脸、不戴墨镜、光线均匀。'; });
    $('#ppick').onclick = () => $('#pimg').click();
    $('#pimg').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      const img = new Image(); img.src = URL.createObjectURL(f); await img.decode().catch(() => {});
      const k = Math.min(1, 1024 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
      $('#pprev').src = img.src; $('#pprev').style.display = 'inline-block'; $('#pgo2').disabled = !blob;
    };
    $('#pgo2').onclick = async () => {
      const s = H.sample;
      if (!s) { out.innerHTML = '<p class="note">这里暂时连不上 AI 解签师。</p>'; return; }
      const lim = await s.limits?.().catch(() => null);
      if (lim && !lim.images) { out.innerHTML = '<p class="note">这里的 AI 暂时不能看图片。</p>'; return; }
      $('#pgo2').disabled = true;
      out.innerHTML = '<div class="result"><h3>解签师正在端详……</h3><div class="ai-out"></div></div>';
      const box = $('.ai-out', out);
      const prompt = kind === 'palm'
        ? '这是一张手掌照片。请按中国传统手相的说法，看生命线、智慧线、感情线、事业线和掌形，给出温暖有趣的解读，每条线一小段，最后给一句鼓励。若照片看不清手掌，就礼貌地请对方换一张。'
        : '这是一张人脸照片。请按中国传统面相的说法，从额头、眉眼、鼻、嘴、下巴几个部位给出温暖有趣的解读，只说正面和中性的内容。不要推测年龄、健康、民族、性取向、性格缺陷等敏感信息，不评价颜值。若照片里不是正脸，就礼貌地请对方换一张。';
      try {
        await s(`${H.MASTER}\n\n${prompt}\n最后加一句：手相面相没有科学依据，只供娱乐。`, { images: [blob], onText: ({ text }) => { box.textContent = text; }, modelTier: 'default', cache: false });
        const h = store.get('hist', []); h.unshift({ m: kind === 'palm' ? 'AI 看手相' : 'AI 看面相', t: Date.now(), q: H.askText(), text: box.textContent }); store.set('hist', h.slice(0, 40));
      } catch (e) { box.textContent = e?.code === 'not_granted' ? '没有获得使用 AI 的许可。' : '这次没能完成解读，稍后再试。'; }
      $('#pgo2').disabled = false;
    };
  });

H.start();
}
