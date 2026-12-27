{
'use strict';
const H = window.HYL, F = window.FOUR;
const { view, showResult, lvTag, askRow, bindAsk, bdInputs, saveBd, rnd, seeded, esc, $, $$, wait, store, parseDate, todayStr } = H;
const hasLunar = typeof window.Solar !== 'undefined';
const add = (g, items) => { const grp = H.METHODS.find(x => x[0] === g); grp[2].splice(g === '热门测试' ? grp[2].length - 2 : grp[2].length, 0, ...items); };
add('东方术数', [['shijing', '诗', '诗经占卜', '随手翻开《诗经》得一句'], ['xiu', '宿', '二十八星宿', '你出生那天的值日星宿']]);
add('西方占卜', [['moon', '月', '月相能量', '今天的月相与你的出生月相'], ['mercury', '逆', '水星逆行', '现在水逆了吗'], ['angel', '天', '天使数字', '总看到 111、520 是什么意思']]);
add('世界各地', [['kyusei', '九', '九星气学', '日本的本命星与流年'], ['geomancy', '沙', '阿拉伯沙占', '在沙上点出十六象']]);
add('热门测试', [['pastlife', '世', '前世今生', '纯娱乐的前世故事']]);
const norm = x => ((x % 360) + 360) % 360, rad = d => d * Math.PI / 180;
const jdNow = (t = Date.now()) => t / 86400000 + 2440587.5;
function sunLon(jd) { const n = jd - 2451545, L = 280.460 + 0.9856474 * n, g = rad(357.528 + 0.9856003 * n); return norm(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)); }
function moonLon(jd) {
  const n = jd - 2451545, L = 218.316 + 13.176396 * n, Mp = rad(134.963 + 13.064993 * n), Ms = rad(357.529 + 0.98560028 * n), D = rad(297.850 + 12.190749 * n), Fm = rad(93.272 + 13.229350 * n);
  return norm(L + 6.289 * Math.sin(Mp) + 1.274 * Math.sin(2 * D - Mp) + 0.658 * Math.sin(2 * D) + 0.214 * Math.sin(2 * Mp) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * Fm) + 0.059 * Math.sin(2 * D - 2 * Mp) + 0.057 * Math.sin(2 * D - Ms - Mp) + 0.053 * Math.sin(2 * D + Mp) + 0.046 * Math.sin(2 * D - Ms) + 0.041 * Math.sin(Mp - Ms) - 0.035 * Math.sin(D) - 0.030 * Math.sin(Mp + Ms));
}
const elong = jd => norm(moonLon(jd) - sunLon(jd));
const fmtDay = t => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// ================= 诗经占卜 =================
view('shijing', '诗经占卜', '古人有“书占”的习惯：心里想着问题，随手翻开一本书，读到的第一句就是答案。这里用的是三千年前的《诗经》。', `${askRow()}
  <div class="stage"><svg id="book" viewBox="0 0 240 150" style="width:min(260px,70vw)"><rect x="10" y="20" width="220" height="120" rx="6" fill="#7d120d"/><path d="M120 24 L20 30 L20 134 L120 128Z" fill="#fbf3e4" stroke="#c9b89a"/><path d="M120 24 L220 30 L220 134 L120 128Z" fill="#fbf3e4" stroke="#c9b89a"/><g id="pages"><path d="M120 24 L220 30 L220 134 L120 128Z" fill="#fffaf0" stroke="#c9b89a"/></g><text x="70" y="84" text-anchor="middle" font-size="22" fill="#8f1812" font-family="Ma Shan Zheng, serif">诗</text><text x="170" y="84" text-anchor="middle" font-size="22" fill="#8f1812" font-family="Ma Shan Zheng, serif">经</text></svg>
  <div class="row" style="margin-top:8px"><button class="btn red" id="sjgo">随手翻开</button></div></div>
  <style>#pages{transform-origin:120px 76px}#pages.turn{animation:turn .35s ease-in-out 5}@keyframes turn{to{transform:scaleX(-1)}}</style>`,
  (root, out) => {
    bindAsk(root); let busy = false;
    $('#sjgo').onclick = async () => {
      if (busy) return; busy = true; out.innerHTML = '';
      const p = $('#pages'); p.classList.remove('turn'); void p.getBoundingClientRect(); p.classList.add('turn');
      await wait(1800); p.classList.remove('turn');
      const s = F.SHIJING[rnd(F.SHIJING.length)];
      showResult(out, `<h3>《${esc(s[1])}》</h3>${lvTag(s[4])}<div class="poem">${esc(s[0].replace(/。(?=.)/g, '。\n'))}</div><dl class="kv"><dt>白话</dt><dd>${esc(s[2])}</dd><dt>启示</dt><dd>${esc(s[3])}</dd></dl><p class="note">西方也有类似的“书占”（bibliomancy），中世纪的人会随手翻开维吉尔的诗集来问事。</p>`, { m: '诗经占卜', text: `《${s[1]}》：${s[0]} 白话：${s[2]} 启示：${s[3]}` });
      busy = false;
    };
  });

// ================= 二十八星宿 =================
view('xiu', '二十八星宿', '古人把天空沿黄道、赤道分成二十八个星区，按四象分为东方青龙、北方玄武、西方白虎、南方朱雀。每天都有一宿值日，看看你出生那天是哪一宿。', `
  <div class="stage"><div class="row">${bdInputs('xu', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="xugo">查我的星宿</button></div></div>`,
  (root, out) => {
    $('#xugo').onclick = () => {
      if (!hasLunar) return;
      const v = $('#xud').value; if (!v) return; saveBd(v);
      const { y, m, d } = parseDate(v), l = Solar.fromYmd(y, m, d).getLunar();
      const html = `<h3>${esc(l.getXiu())}宿 · ${esc(l.getZheng())}${esc(l.getAnimal())}</h3>${lvTag(l.getXiuLuck() === '吉' ? '上吉' : '中平')}<span class="tag mid">${esc(l.getGong())}方${esc(l.getShou())}</span>
        <dl class="kv"><dt>七政</dt><dd>${esc(l.getZheng())}（日月金木水火土轮值）</dd><dt>动物</dt><dd>${esc(l.getAnimal())}</dd><dt>四象</dt><dd>${esc(l.getGong())}方${esc(l.getShou())}</dd><dt>宿歌</dt><dd>${esc(l.getXiuSong())}</dd></dl>
        <p class="note">宿歌出自古代择日书，原本是说哪一宿值日适合做什么事。今天值日的是${esc(lunarToday())}宿。</p>`;
      showResult(out, html, { m: '二十八星宿', text: `出生值日星宿：${l.getXiu()}宿（${l.getZheng()}${l.getAnimal()}，${l.getGong()}方${l.getShou()}，${l.getXiuLuck()}）` });
    };
  });
function lunarToday() { return hasLunar ? Solar.fromDate(new Date()).getLunar().getXiu() : ''; }

// ================= 月相能量 =================
const PHASES = [['新月', '适合许愿、设定新目标'], ['蛾眉月', '适合迈出第一小步'], ['上弦月', '适合克服阻力、做决定'], ['盈凸月', '适合调整细节、坚持下去'], ['满月', '适合庆祝成果、放下包袱'], ['亏凸月', '适合分享、感恩、复盘'], ['下弦月', '适合清理、断舍离'], ['残月', '适合休息、独处、冥想']];
const BIRTH_TYPE = ['新月型：凭直觉行动，热爱开创', '眉月型：在旧习惯里努力长出新的自己', '上弦型：行动派，越有挑战越来劲', '盈凸型：追求成长，喜欢不断精进', '满月型：重视关系，善于理解他人', '播种型：喜欢传播想法，像老师一样分享', '下弦型：有主见，敢于打破旧框架', '残月型：有远见，带着智慧与包容'];
function moonSVG(e) {
  const r = 70, rx = Math.abs(Math.cos(rad(e))) * r, wax = e < 180;
  const lit = wax ? `M0 ${-r} A${r} ${r} 0 0 1 0 ${r} A${rx} ${r} 0 0 ${e < 90 ? 0 : 1} 0 ${-r}Z` : `M0 ${-r} A${r} ${r} 0 0 0 0 ${r} A${rx} ${r} 0 0 ${e > 270 ? 1 : 0} 0 ${-r}Z`;
  return `<svg viewBox="-90 -90 180 180" style="width:min(200px,56vw)"><circle r="${r}" fill="#2b2440"/><path d="${lit}" fill="#fff6d8"/><circle r="${r}" fill="none" stroke="#e7b54a" stroke-width="2" opacity=".6"/></svg>`;
}
function nextPhase(target) { // 找下一次距角穿过 target（0 新月，180 满月）的时刻
  let t = Date.now(), prev = elong(jdNow(t));
  for (let i = 1; i <= 24 * 31; i++) {
    const tt = t + i * 3600000, e = elong(jdNow(tt));
    const crossed = target === 0 ? (e < prev && prev > 300 && e < 60) : (prev < 180 && e >= 180);
    if (crossed) return tt;
    prev = e;
  }
  return null;
}
view('moon', '月相能量', '月亮每 29.5 天圆缺一次。看看今天的月相适合做什么，再填生日，看看你出生时是什么月相（西方占星家鲁迪雅把它分成八种性格类型）。', `
  <div class="stage"><div id="mnow"></div><div class="row">${bdInputs('mo', true)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="mogo">看我的出生月相</button></div></div>`,
  (root, out) => {
    const e = elong(jdNow()), pi = Math.floor(norm(e + 22.5) / 45) % 8, ill = Math.round((1 - Math.cos(rad(e))) / 2 * 100);
    const nNew = nextPhase(0), nFull = nextPhase(180);
    $('#mnow').innerHTML = `${moonSVG(e)}<h3 style="font-size:28px;color:var(--red2)">今天：${PHASES[pi][0]}</h3><p>亮面约 ${ill}%，${PHASES[pi][1]}。</p><p class="note">${nNew ? `下次新月 ${fmtDay(nNew)}` : ''}${nFull ? ` · 下次满月 ${fmtDay(nFull)}` : ''}（按你手机的时区，误差约半天）</p>`;
    $('#mogo').onclick = () => {
      const dv = $('#mod').value, tv = $('#mot').value || '12:00'; if (!dv) return; saveBd(dv, tv);
      const { y, m, d } = parseDate(dv), [hh, mi] = tv.split(':').map(Number);
      const t = new Date(y, m - 1, d, hh, mi).getTime(), be = elong(jdNow(t)), bi = Math.floor(be / 45) % 8;
      const bill = Math.round((1 - Math.cos(rad(be))) / 2 * 100);
      showResult(out, `<h3>出生月相：${BIRTH_TYPE[bi].split('：')[0]}</h3>${moonSVG(be)}<p>${BIRTH_TYPE[bi]}。</p><p class="note">出生时月亮与太阳相距 ${Math.round(be)}°，亮面约 ${bill}%。月亮对潮汐的影响是真实的；有少数研究发现满月前后人睡得略浅，但没有可靠证据表明月相会左右性格或运气。</p>`, { m: '月相能量', text: `出生月相 ${Math.round(be)}°，${BIRTH_TYPE[bi]}` });
    };
  });

// ================= 水星逆行 =================
view('mercury', '水星逆行', '水星每年有三次看起来在星空中“倒着走”，占星里认为这时沟通、交通、电子产品容易出状况，俗称“水逆”。', `<div class="stage" id="mcbox"></div>`,
  (root, out) => {
    const today = todayStr();
    const cur = F.RETRO.find(r => r[0] <= today && today <= r[1]);
    const next = F.RETRO.find(r => r[0] > today);
    const fmt = s => { const [y, m, d] = s.split('-').map(Number); return `${y}年${m}月${d}日`; };
    $('#mcbox').innerHTML = `<h3 style="font-size:34px;color:var(--red2)">${cur ? '现在正在水逆' : '现在没有水逆'}</h3><p>${cur ? `这一轮从 ${fmt(cur[0])} 到 ${fmt(cur[1])}。` : next ? `下一次从 ${fmt(next[0])} 开始，到 ${fmt(next[1])} 结束。` : '暂无后续日期数据。'}</p>`;
    const html = `<h3>水逆日期</h3><div class="scroll"><table class="zg"><tr><th>开始</th><th>结束</th><th></th></tr>${F.RETRO.map(r => `<tr><td>${fmt(r[0])}</td><td>${fmt(r[1])}</td><td>${r === cur ? '进行中' : r[1] < today ? '已结束' : ''}</td></tr>`).join('')}</table></div>
      <dl class="kv"><dt>水逆宜</dt><dd>复盘、修改、重新联系老朋友、整理文件、做备份</dd><dt>水逆忌</dt><dd>冲动签约、随手删资料、话说得太满</dd></dl>
      <p class="note">日期取自公开星历（美国东部时间附近），换算到北京时间可能差一天。天文上，“逆行”只是地球超过水星时看到的视觉效果，水星并没有真的倒着走。觉得水逆时事事不顺，多半是因为我们更容易注意到符合预期的坏事。</p>`;
    showResult(out, html, { m: '水星逆行', text: cur ? `正在水逆：${cur[0]} 至 ${cur[1]}` : next ? `下次水逆：${next[0]} 至 ${next[1]}` : '无数据' });
  });

// ================= 天使数字 =================
view('angel', '天使数字', '最近总是看到同样的数字，比如时钟上的 11:11、车牌上的 888？西方新时代文化认为这是“天使”在给你传信。', `
  <div class="stage"><div class="row"><label class="f">你常看到的数字<input id="anq" inputmode="numeric" maxlength="6" placeholder="例如 111、1111、520"></label></div><div class="row" style="margin-top:10px"><button class="btn red" id="ango">解读</button></div>
  <p class="note">可以试试：${Object.keys(F.ANGEL).join(' · ')}</p></div>`,
  (root, out) => {
    $('#ango').onclick = () => {
      const q = ($('#anq').value || '').replace(/\D/g, ''); if (!q) return;
      let key = F.ANGEL[q] ? q : null;
      if (!key && /^(\d)\1+$/.test(q)) key = q[0].repeat(3);
      const msg = key ? F.ANGEL[key] : `${q} 没有固定说法。按数字学把它各位相加：${q.split('').join('+')} = ${q.split('').reduce((s, x) => s + +x, 0)}，可以看看“生命灵数”里这个数字的含义。`;
      showResult(out, `<h3>${esc(q)}</h3><p>${esc(msg)}</p><p class="note">“天使数字”的说法在 2000 年后随畅销书流行起来。心理学上，人脑天生擅长发现规律，一旦留意某个数字，就会觉得它到处都是，这叫频率错觉（Baader-Meinhof 现象）。</p>`, { m: '天使数字', text: `${q}：${msg}` });
    };
  });

// ================= 九星气学 =================
const KY_ORDER = ['中', '西北', '西', '东北', '南', '北', '西南', '东', '东南'];
const yearStar = Y => ((1 + (2026 - Y)) % 9 + 9 - 1) % 9 + 1;
view('kyusei', '九星气学', '九星气学源自中国的洛书九宫，在日本发展成流行的算命方法。用出生年（以立春为界）算出你的本命星，再看它今年飞到九宫的哪个位置。', `
  <div class="stage"><div class="row">${bdInputs('ky', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="kygo">查本命星</button></div></div>`,
  (root, out) => {
    $('#kygo').onclick = () => {
      const v = $('#kyd').value; if (!v) return; saveBd(v);
      const { y, m, d } = parseDate(v);
      let Y = y; if (hasLunar && Solar.fromYmd(y, m, d).getLunar().getYearZhiByLiChun() !== '子丑寅卯辰巳午未申酉戌亥'[((y - 4) % 12 + 12) % 12]) Y = y - 1;
      const mine = yearStar(Y), s = F.KYUSEI[mine];
      const now = hasLunar ? Solar.fromDate(new Date()).getLunar() : null;
      let NY = new Date().getFullYear(); if (now && now.getYearZhiByLiChun() !== '子丑寅卯辰巳午未申酉戌亥'[((NY - 4) % 12 + 12) % 12]) NY -= 1;
      const c = yearStar(NY), at = {}; KY_ORDER.forEach((p, i) => { at[p] = ((c - 1 + i) % 9) + 1; });
      const pos = Object.keys(at).find(p => at[p] === mine), pal = F.KYUSEI_PALACE[pos];
      const html = `<h3>${s[0]}</h3><span class="tag">五行属${s[1]}</span><span class="tag mid">${NY} 年在${pal[0]}</span><dl class="kv"><dt>性格</dt><dd>${s[2]}</dd><dt>${NY} 年</dt><dd>本命星飞到${pos === '中' ? '中宫' : pos + '方' + pal[0]}：${pal[1]}</dd><dt>年份</dt><dd>${Y} 年生（立春为界），${NY} 年的中宫星是${F.KYUSEI[c][0]}</dd></dl><p class="note">九星每年轮转一格，九年一个循环，所以日本人会说“今年运气在低谷，明年就转运了”。</p>`;
      showResult(out, html, { m: '九星气学', text: `本命星${s[0]}，${s[2]} ${NY}年在${pal[0]}：${pal[1]}` });
    };
  });

// ================= 阿拉伯沙占 =================
const dotsSVG = (f, sz = 1) => `<svg viewBox="0 0 30 64" style="width:${22 * sz}px;height:${46 * sz}px">${f.map((n, i) => n === 1 ? `<circle cx="15" cy="${8 + i * 16}" r="4" fill="currentColor"/>` : `<circle cx="8" cy="${8 + i * 16}" r="4" fill="currentColor"/><circle cx="22" cy="${8 + i * 16}" r="4" fill="currentColor"/>`).join('')}</svg>`;
const addFig = (a, b) => a.map((x, i) => ((x + b[i]) % 2 === 0 ? 2 : 1));
const figOf = f => F.GEO.find(g => g[2].every((x, i) => x === f[i]));
view('geomancy', '阿拉伯沙占', '沙占（ʿilm al-raml）起源于中东和北非，后来传到欧洲。占卜者在沙上随手戳出十六行点，按每行点数的单双得到四个“母象”，再一层层推出女儿、侄女、证人，最后得到“法官”，就是答案。', `${askRow()}
  <div class="stage"><div id="sand" style="background:#e6cf9c;border-radius:14px;min-height:120px;padding:10px;color:#5b3a1a;font-size:13px;line-height:1.5;text-align:left"></div><div class="row" style="margin-top:10px"><button class="btn red" id="gego">在沙上点十六行</button></div></div>`,
  (root, out) => {
    bindAsk(root); let busy = false;
    $('#gego').onclick = async () => {
      if (busy) return; busy = true; out.innerHTML = ''; $('#sand').innerHTML = '';
      const rows = [];
      for (let i = 0; i < 16; i++) {
        const n = 4 + rnd(12); rows.push(n % 2 ? 1 : 2);
        $('#sand').insertAdjacentHTML('beforeend', `<div>${'•'.repeat(n)} <small>（${n}，${n % 2 ? '单' : '双'}）</small></div>`);
        await wait(90);
      }
      const M = [0, 1, 2, 3].map(k => rows.slice(k * 4, k * 4 + 4));
      const D = [0, 1, 2, 3].map(r => M.map(m => m[r]));
      const N = [addFig(M[0], M[1]), addFig(M[2], M[3]), addFig(D[0], D[1]), addFig(D[2], D[3])];
      const RW = addFig(N[0], N[1]), LW = addFig(N[2], N[3]), J = addFig(RW, LW);
      const g = figOf(J), cell = (f, lab) => { const x = figOf(f); return `<figure style="margin:0;text-align:center;color:${x[3] === '吉' ? 'var(--red2)' : x[3] === '凶' ? 'var(--mute)' : 'var(--ink)'}">${dotsSVG(f)}<figcaption style="font-size:12px">${lab}<br>${x[0]}</figcaption></figure>`; };
      const chart = `<div class="row" style="gap:6px">${[...M].reverse().map((f, i) => cell(f, '母' + (4 - i))).join('')}${[...D].reverse().map((f, i) => cell(f, '女' + (4 - i))).join('')}</div><div class="row" style="gap:6px">${[...N].reverse().map((f, i) => cell(f, '侄' + (4 - i))).join('')}</div><div class="row" style="gap:18px">${cell(LW, '左证人')}${cell(RW, '右证人')}</div><div class="row">${cell(J, '法官')}</div>`;
      const html = `<h3>法官：${g[0]} ${g[1]}</h3>${lvTag(g[3] === '吉' ? '上吉' : g[3] === '凶' ? '下' : '中平')}<p>${g[4]}</p>${chart}<p class="note">十六象各有阿拉伯语和拉丁语名字，欧洲中世纪的学者也很热衷沙占。按规则，“法官”永远是点数为偶数的八个象之一。</p>`;
      showResult(out, html, { m: '阿拉伯沙占', text: `法官 ${g[0]}（${g[1]}）：${g[4]} 左证人${figOf(LW)[0]}，右证人${figOf(RW)[0]}` });
      busy = false;
    };
  });

// ================= 前世今生 =================
view('pastlife', '前世今生', '输入名字和生日，生成一个属于你的“前世故事”。纯属娱乐，同样的输入永远得到同样的故事。', `
  <div class="stage"><div class="row"><label class="f">名字<input id="plnm" maxlength="12"></label>${bdInputs('pl', false)}</div><div class="row" style="margin-top:10px"><button class="btn red" id="plgo">看看我的前世</button></div></div>`,
  (root, out) => {
    $('#plnm').value = store.get('nick', '');
    $('#plgo').onclick = () => {
      const nm = ($('#plnm').value || '').trim(), v = $('#pld').value; if (!v) return; saveBd(v); if (nm) store.set('nick', nm);
      const r = seeded('past|' + nm + '|' + v), pick = a => a[Math.floor(r() * a.length)];
      const era = pick(F.PAST.era), role = pick(F.PAST.role), trait = pick(F.PAST.trait), lesson = pick(F.PAST.lesson);
      const html = `<h3>${esc(era)}的${esc(role)}</h3><p>前世的你生活在${esc(era)}，是一位${esc(trait)}的${esc(role)}。那一世你把很多心力给了别人，这一世的课题是：<b>${esc(lesson)}</b>。</p><p class="note">这是按名字和生日随机拼出来的小故事，没有任何依据。觉得有点像你？那可能是巴纳姆效应在起作用。</p>`;
      showResult(out, html, { m: '前世今生', text: `前世：${era}的${role}，${trait}；今生课题：${lesson}` });
    };
  });

H.start();
}
