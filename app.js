installChapterLabs();
installScenes();

const $ = (selector, root = document) => root.querySelector(selector);
const main = $('#main');
const search = $('#search');
const pad = n => String(n).padStart(2, '0');
const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const read = (key, fallback) => {
 try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private browsing can disable storage. */ } };
const previous = read('netlab.done.v1', []);
const done = new Set(Array.isArray(previous) ? previous.filter(id => lessons.some(item => item.id === id)) : []);
let active = null;
let index = 0;
let scenario = 0;
let timer = null;
let speed = '1';
let last = read('netlab.last.v1', '');
const chapters = curriculum.map((section, i) => ({section, items:lessons.filter(item => item.chapter === i + 1)}));
const modes = {flow:'报文流向', bars:'量化对比', stack:'结构视图', bits:'序列视图', trace:'TCP 字节与报文追踪', sequence:'机制状态演进'};
const publisher = 'https://cbjj.phei.com.cn/module/goods/wssd_content.jsp?bookid=70139';
const catalog = 'https://www.yuntaigo.com/book.action?recordid=b2hvZmxtaGM5Nzg3MTIxNTI3ODUy';
const transportSlides = 'https://www.csd.uwo.ca/~wsun228/networks/slide/ch05.pdf';
const rfc = ids => ids.map(id => `<a href="https://www.rfc-editor.org/info/rfc${id}/" target="_blank" rel="noopener noreferrer">RFC ${id} · ${references[id]} ↗</a>`).join('');

function renderNav() {
 const value = search.value.trim().toLowerCase();
 const current = location.hash.slice(1);
 const open = new Set([...document.querySelectorAll('details[open][data-chapter]')].map(el => el.dataset.chapter));
 let hits = 0;
 $('#navigation').innerHTML = chapters.map(({section:[title,tag],items}, i) => {
  const shown = items.filter(item => `${title} ${tag} ${item.title} ${item.tag} ${item.prompt} ${item.steps.map(step => step.note).join(' ')}`.toLowerCase().includes(value));
  if (!shown.length) return '';
  hits += shown.length;
  const expanded = Boolean(value) || open.has(String(i)) || (!current || current === 'home' ? i === 0 : shown.some(item => item.id === current));
  return `<details data-chapter="${i}" ${expanded ? 'open' : ''}><summary><span class="nav-num">${pad(i+1)}</span><span>${title}</span><span class="nav-count">${shown.length}</span></summary><div class="nav-items">${shown.map(item => `<a href="#${item.id}"${current === item.id ? ' aria-current="page"' : ''}><span>${item.title}</span>${done.has(item.id) ? '<span class="tick" aria-label="已通过">✓</span>' : ''}</a>`).join('')}</div></details>`;
 }).join('') || '<p class="no-match">没有找到匹配的知识点。</p>';
 $('#progress-text').textContent = `${done.size} / ${lessons.length}`;
 $('#progress').max = lessons.length;
 $('#progress').value = done.size;
 return hits;
}

const heroArt = `<svg viewBox="0 0 440 268" class="hero-art" role="img" aria-label="数据包在网络节点间移动的示意图"><defs><linearGradient id="beam" x2="100%" y2="100%"><stop stop-color="#34d6a0"/><stop offset="1" stop-color="#7498ff"/></linearGradient></defs><circle cx="227" cy="128" r="103" fill="none" stroke="#33485e" stroke-dasharray="3 7"/><circle cx="227" cy="128" r="68" fill="#192e3c" stroke="#385462"/><path d="M86 72 227 128 367 56M227 128l130 78M227 128 100 210M86 72l14 138m267-154-10 150" fill="none" stroke="#385567" stroke-width="1.5"/><path d="M86 72 227 128 357 206" fill="none" stroke="url(#beam)" stroke-width="2.5"/><g fill="#122635" stroke="#597589" stroke-width="2"><circle cx="86" cy="72" r="16"/><circle cx="367" cy="56" r="13"/><circle cx="100" cy="210" r="13"/><circle cx="357" cy="206" r="16"/></g><g fill="#77ebc3"><circle cx="86" cy="72" r="4"/><circle cx="153" cy="99" r="5"/><circle cx="227" cy="128" r="7" fill="#132637"/><circle cx="357" cy="206" r="4"/></g><rect x="203" y="104" width="48" height="48" rx="12" fill="#79e6bb"/><path d="m212 120 15-8 15 8-15 8Zm0 0v15l15 8 15-8v-15m-15 8v15" fill="none" stroke="#11362e" stroke-width="2"/><g fill="#96adbf" font-family="monospace" font-size="10"><text x="50" y="48">01 / HOST</text><text x="336" y="32">02 / LINK</text><text x="52" y="240">03 / EDGE</text><text x="319" y="238">04 / DEST</text></g></svg>`;

function home() {
 const resume = lessons.find(item => item.id === last && !done.has(item.id)) || lessons.find(item => !done.has(item.id)) || lessons[0];
 main.innerHTML = `<section class="hero"><div class="hero-copy"><div class="kicker"><span></span> 自主学习路线 / 01–10</div><h1>别背协议。<br>看见数据<span>怎么走。</span></h1><p>从一条发不出去的消息开始，亲手推演信号、分组、路由与网页背后的机制。每个知识点都先猜结果，再用动画验证。</p><div class="hero-actions"><a class="btn primary" href="#${resume.id}">${done.size || last ? '继续学习' : '开始第一课'} <span aria-hidden="true">→</span></a><a class="btn ghost" href="#dns">试做 DNS 实验</a></div></div>${heroArt}</section>
 <div class="stats"><div><strong>${pad(chapters.length)}</strong> 章学习路径</div><div><strong>${lessons.length}</strong> 个核心知识点</div><div><strong>${done.size}</strong> 个知识点已通过</div></div>
 <section class="chapter-section" aria-labelledby="chapter-title"><div class="section-label">THE CURRICULUM</div><h2 id="chapter-title">从底层信号到上层应用</h2><p class="intro">按章节走完一条路径，或者用目录搜索直达想研究的问题。</p><div class="cards">${chapters.map(({section:[title,tag,desc],items},i) => `<article class="chapter-card" style="--tone:${['mint','blue','purple'][i%3]}"><div class="card-top"><span class="tile">${pad(i+1)}</span><span class="mono">${escape(tag)}</span></div><h3>${title}</h3><p>${desc}</p><a href="#${(items.find(item => !done.has(item.id)) || items[0]).id}">进入章节 <span aria-hidden="true">→</span><small>${items.filter(item => done.has(item.id)).length} / ${items.length} 已通过</small></a></article>`).join('')}</div></section>`;
}

function sources() {
 main.innerHTML = `<div class="section-label">REFERENCES</div><h1 class="page-title">教材版本与参考资料</h1><div class="source-grid"><section class="panel"><h2>主线：第九版</h2><p>谢希仁、谢钧、邢长友编著，电子工业出版社，ISBN 9787121527852。章节以出版社公开资料为准：第 9 章专设新型网络技术，包含 SDN、NFV 与数据中心网络。本网站选取核心概念制作原创动画，不是教材原文或全书逐小节复刻。</p><a href="${publisher}" target="_blank" rel="noopener noreferrer">查看出版社修订说明 ↗</a> <a href="${catalog}" target="_blank" rel="noopener noreferrer">查看分章目录 ↗</a> <a href="${transportSlides}" target="_blank" rel="noopener noreferrer">查看第 5 章公开教学课件 ↗</a></section><section class="panel"><h2>对照：工作区第五版</h2><p>本地 2008 年版 PDF 是扫描件。本课程对照其书签目录中的经典议题，如存储转发、时延和分层；旧版部署技术只作为历史背景，而不是现行实践依据。</p></section><section class="panel"><h2>延伸：协议原始规范</h2><p>有些实验为了突出机制，省略了协议状态和例外；规范正文可用来验证细节。动画是教学示意，不会发出真实网络报文。</p><div class="rfc-list">${rfc(Object.keys(references))}</div></section></div>`;
}

function sceneBlock(item) {
 if (!item.scene) return '';
 const {role, title, body, stakes} = item.scene;
 return `<section class="scene"><span class="section-label">00 / 现场还原</span><div class="scene-head"><strong>${escape(title)}</strong>${role ? `<span class="scene-role">${escape(role)}</span>` : ''}</div><p>${escape(body)}</p>${stakes ? `<p class="scene-stakes">⚠ ${escape(stakes)}</p>` : ''}</section>`;
}

function lecture(item) {
 const number = lessons.indexOf(item);
 const [question, options] = item.quiz;
 main.innerHTML = `<div class="section-label">CHAPTER ${pad(item.chapter)} / ${curriculum[item.chapter-1][0]}</div><h1 class="page-title">${item.title}</h1><div class="lesson-tag">${item.tag} <span>·</span> LAB ${pad(number+1)}</div>
 ${sceneBlock(item)}<section class="question"><span class="section-label">01 / 先预测</span><h2>${item.prompt}</h2><p>先在心里给出一个猜测。然后逐步播放，留意哪一步支持或推翻你的想法。</p></section>
 <section class="lab" aria-labelledby="lab-title"><div class="lab-header"><div><span class="section-label">02 / 观察实验</span><h2 id="lab-title">${modes[item.mode]}</h2></div><div class="lab-status"><i></i><span id="lab-status">暂停</span></div></div>${item.variant ? `<div class="variants" role="group" aria-label="实验条件"><span>切换条件</span>${variantLabels[item.variant].map((label, i) => `<button type="button" data-action="variant" data-index="${i}" aria-pressed="${i===0}">${label}</button>`).join('')}</div>` : ''}<div class="lab-grid"><div class="lab-stage"><div id="visual" class="visual" aria-hidden="true"></div><div class="transport" role="group" aria-label="实验控制"><button type="button" class="btn primary" data-action="play" id="play">▶ 播放</button><button type="button" class="btn" data-action="prev" id="prev" aria-label="上一步">←</button><button type="button" class="btn" data-action="next" id="next" aria-label="下一步">→</button><button type="button" class="btn" data-action="reset">重置</button><label class="speed">速度 <select id="speed" aria-label="播放速度"><option value="0.65">0.65×</option><option value="1">1×</option><option value="1.5">1.5×</option></select></label></div></div><div class="lab-notes"><div class="step-count" id="step-count"></div><div id="step-note" role="status" aria-live="polite"></div><ol id="timeline" aria-label="实验步骤"></ol></div></div></section>
 <div class="lesson-grid"><section class="panel quiz"><span class="section-label">03 / 验证理解</span><h2>${question}</h2><div class="choices">${options.map((option,i) => `<button type="button" data-action="answer" data-index="${i}" aria-pressed="false"><span>${String.fromCharCode(65+i)}</span>${option}</button>`).join('')}</div><p class="feedback" id="feedback" role="status">${done.has(item.id) ? '已通过。你可以重新作答。' : '选择一个答案，查看它背后的理由。'}</p></section><section class="panel extension"><span class="section-label">04 / 换个场景</span><h2>${item.extension[0]}</h2><details><summary>展开思路</summary><p>${item.extension[1]}</p></details>${item.refs.length ? `<div class="rfc-list">${rfc(item.refs)}</div>` : ''}</section></div>
 <div class="lesson-links">${number ? `<a href="#${lessons[number-1].id}">← ${lessons[number-1].title}</a>` : '<a href="#home">← 课程总览</a>'}${number < lessons.length-1 ? `<a href="#${lessons[number+1].id}">${lessons[number+1].title} →</a>` : '<a href="#home">返回学习总览 →</a>'}</div>`;
 $('#speed').value = speed;
 draw();
}

function flowGraphic(item, frame) {
 const layouts = {2:[[110,140],[490,140]],3:[[95,145],[300,70],[505,145]],4:[[95,135],[290,57],[290,213],[505,135]],5:[[100,135],[300,135],[105,49],[498,49],[498,220]]};
 const points = layouts[item.nodes.length];
 const edges = entry => !entry ? [] : (Array.isArray(entry[1]) ? entry[1] : [entry[1]]).map(end => entry[2] ? [end,entry[0]] : [entry[0],end]);
 const current = edges(frame.edge);
 const base = new Map(item.steps.flatMap(s => edges(s.edge)).filter(([a,b]) => a !== b).map(pair => [pair.slice().sort().join(','),pair]));
 const path = (a,b) => {
  const [x,y] = points[a]; const [u,v] = points[b];
  if (a === b) return `M${x-34} ${y-18} C${x-82} ${y-98} ${x+82} ${y-98} ${x+34} ${y-18}`;
  const dx = u-x; const dy = v-y;
  const trim = Math.min(57/Math.max(1, Math.abs(dx)),24/Math.max(1, Math.abs(dy)));
  return `M${x+dx*trim} ${y+dy*trim} L${u-dx*trim} ${v-dy*trim}`;
 };
 return `<div class="flow"><div class="diagram-label"><span class="live-dot"></span> ${escape(frame.visual)}</div><svg viewBox="0 0 600 265" focusable="false"><defs><marker id="arrow" viewBox="0 0 10 10" markerWidth="5" markerHeight="5" refX="8" refY="5" orient="auto-start-reverse"><path d="M0 0L10 5 0 10z" fill="#36d5a3"/></marker></defs>${[...base.values()].map(([a,b]) => `<path class="wire" d="${path(a,b)}"/>`).join('')}${current.map(([a,b]) => `<path class="wire on" d="${path(a,b)}" marker-end="url(#arrow)"/><circle class="packet" r="6"><animateMotion path="${path(a,b)}" dur="1.25s" fill="freeze"/></circle>`).join('')}${item.nodes.map((label,i) => {const [x,y] = points[i]; return `<g class="node ${current.some(edge => edge.includes(i)) ? 'lit' : ''}"><rect x="${x-56}" y="${y-22}" width="112" height="44" rx="9"/><text x="${x}" y="${y+5}" text-anchor="middle">${escape(label)}</text></g>`;}).join('')}</svg></div>`;
}

const traceStates = {pending:'未到达',missing:'丢失／缺口',buffered:'已缓存',delivered:'可按序交付',inflight:'已发待确认',sendable:'可发送',blocked:'窗外',confirmed:'已确认'};
function traceGraphic(frame) {
 const {cells,ack,duplicate,sack,event,direction,focus,meter} = frame;
 const senderWindow = frame.cells.some(([, , state]) => ['inflight','sendable','blocked','confirmed'].includes(state));
 return `<div class="tcp-trace" role="group" aria-label="TCP 状态追踪"><div class="trace-lane"><span>发送端</span><div class="trace-wire" data-direction="${direction}"><span>${escape(event)}</span></div><span>接收端</span></div><div class="trace-metrics"><span>下一个期待字节 <strong>${ack}</strong></span>${duplicate !== undefined ? `<span>重复 ACK <strong>${duplicate}</strong></span>` : ''}${sack ? `<span>SACK <strong>${escape(sack)}</strong></span>` : ''}</div><ol class="trace-cells" aria-label="${senderWindow ? '发送端窗口字节块' : '接收端字节块'}">${cells.map(([first,end,state],i) => `<li class="${state}${i === focus ? ' trace-focus' : ''}"><strong>${first}–${end}</strong><small>${traceStates[state]}</small></li>`).join('')}</ol>${meter ? `<div class="trace-meter"><span>计时 ${meter[0]} / ${meter[1]} 秒</span><meter min="0" max="${meter[1]}" value="${meter[0]}" aria-label="超时计时"></meter></div>` : ''}</div>`;
}

function coverage() {
 main.innerHTML = `<div class="section-label">COVERAGE / 第九版</div><h1 class="page-title">课程覆盖清单</h1><p class="intro">9 章 · ${chapterMap.length} 个站内专题 · ${lessons.length} 个实验。专题编号用于站内导航；未获完整原书正文核对，不代表逐页无遗漏。</p><div class="coverage-grid">${chapters.map(({section:[title]},i) => `<details class="panel coverage-chapter" ${i===0 ? 'open' : ''}><summary><strong>第 ${i+1} 章 · ${escape(title)}</strong><span>${chapterMap.filter(group => group.chapter===i+1).length} 个专题</span></summary><div>${chapterMap.filter(group => group.chapter===i+1).map(({number,label,ids}) => `<section><h2>${number} · ${escape(label)}</h2><ul>${ids.map(id => `<li><a href="#${id}">${escape(lessons.find(item => item.id === id).title)}${done.has(id) ? ' · 已通过' : ''}</a></li>`).join('')}</ul></section>`).join('')}</div></details>`).join('')}</div>`;
}

function draw() {
 const frames = getSteps(active, scenario);
 const frame = frames[index];
 const visual = $('#visual');
 const toArr = (v) => Array.isArray(v) ? v : [v];
 const curVis = toArr(frame.visual);
 if (active.mode === 'trace') {
  visual.removeAttribute('aria-hidden');
  visual.innerHTML = traceGraphic(frame.visual);
 }
 else if (active.mode === 'sequence') {
  visual.removeAttribute('aria-hidden');
  const earlier = frames[index - 1];
  const prevVis = toArr(earlier?.visual);
  const previousTokens = new Set(prevVis.slice(1));
  const currentTokens = new Set(curVis.slice(1));
  const state = (entry, side, comparison) => entry ? `<div class="state-side"><h4>${side} · ${escape(entry.title)}</h4><ul>${toArr(entry.visual).slice(1).map(token => `<li data-change="${comparison.has(token) ? 'same' : side === '当前' ? 'added' : 'removed'}">${escape(token)}</li>`).join('')}</ul></div>` : '';
  visual.innerHTML = `<div class="state-board" aria-label="对比前后状态">${state(earlier,'上一步',currentTokens)}${earlier ? '<span class="state-arrow" aria-hidden="true">→</span>' : ''}${state(frame,'当前',previousTokens)}</div>`;
 }
 else if (active.mode === 'flow') visual.innerHTML = flowGraphic(active, frame);
 else if (active.mode === 'bars') {
  const max = Math.max(1,...active.steps.concat(getSteps(active,1)).flatMap(s => s.visual.map(bar => bar[1])));
  visual.innerHTML = `<div class="bars">${curVis.map(([name,value,unit]) => `<div class="bar-row"><span>${escape(name)}</span><div class="bar-track"><i style="--width:${100*value/max}%"></i></div><strong>${value} ${escape(unit)}</strong></div>`).join('')}</div>`;
 } else visual.innerHTML = `<div class="tokens ${active.mode}">${curVis.map((token,i) => `<span style="--order:${i}">${escape(token)}</span>`).join('')}</div>`;
 if (matchMedia('(prefers-reduced-motion: reduce)').matches) visual.querySelectorAll('animateMotion').forEach(element => element.remove());
 $('#step-count').textContent = `STEP ${pad(index+1)} / ${pad(frames.length)}`;
 $('#step-note').innerHTML = `<h3>${escape(frame.title)}</h3><p>${escape(frame.note)}</p>`;
 const timeline = $('#timeline');
 if (timeline.children.length !== frames.length || Array.from(timeline.querySelectorAll('button')).some((button,i) => button.dataset.title !== frames[i].title)) {
  timeline.innerHTML = frames.map((s,i) => `<li><button type="button" data-action="seek" data-index="${i}" data-title="${escape(s.title)}"><span>${pad(i+1)}</span>${escape(s.title)}</button></li>`).join('');
 }
 timeline.querySelectorAll('button').forEach((button,i) => i===index ? button.setAttribute('aria-current','step') : button.removeAttribute('aria-current'));
 main.querySelectorAll('[data-action="variant"]').forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.index)===scenario));
 $('#prev').disabled = index === 0;
 $('#next').disabled = index === frames.length-1;
 updatePlay();
}

function updatePlay() {
 const play = $('#play');
 if (!play) return;
 play.textContent = timer !== null ? 'Ⅱ 暂停' : index === getSteps(active,scenario).length - 1 ? '↻ 重播' : '▶ 播放';
 $('#lab-status').textContent = timer !== null ? '播放中' : '逐步模式';
}
function pause() { clearInterval(timer); timer = null; updatePlay(); }
function start() {
 timer = setInterval(() => {
  index++;
  if (index >= getSteps(active,scenario).length - 1) pause();
  draw();
 }, 2750 / Number(speed));
 updatePlay();
}

function route(initial = false) {
 if (active) pause();
 const id = location.hash.slice(1);
 if (id === 'main') { main.focus(); return; }
 active = lessons.find(item => item.id === id) || null;
 index = 0; scenario = 0;
 if (active) { last = active.id; store('netlab.last.v1', last); lecture(active); }
 else if (id === 'sources') sources();
 else if (id === 'coverage') coverage();
 else home();
 const pageLabel = id === 'coverage' ? '课程覆盖清单' : id === 'sources' ? '参考资料' : '';
 $('#crumb').textContent = active ? curriculum[active.chapter-1][0] : pageLabel || '学习路径';
 document.title = active || pageLabel ? `${active?.title || pageLabel} · 网络实验室` : '网络实验室 · 计算机网络可视化课程';
 renderNav();
 setMenu(false);
 if (!initial) { main.focus({preventScroll:true}); window.scrollTo(0,0); }
}
function setMenu(expanded) { $('#menu').setAttribute('aria-expanded', expanded); $('#sidebar').classList.toggle('open', expanded); }
$('#menu').addEventListener('click', () => { const expanded = $('#menu').getAttribute('aria-expanded') !== 'true'; setMenu(expanded); if (expanded) search.focus(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && $('#menu').getAttribute('aria-expanded') === 'true') { setMenu(false); $('#menu').focus(); } });
$('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); main.scrollIntoView(); });
search.addEventListener('input', renderNav);
search.addEventListener('keydown', event => {
 if (event.key === 'Enter' && search.value.trim()) { const match = $('.nav-items a'); if (match) { if (location.hash === match.hash) route(); else location.hash = match.hash; } }
});
$('#navigation').addEventListener('click', event => { if (event.target.closest('a')?.hash === location.hash) route(); });
main.addEventListener('change', event => { if (event.target.id === 'speed') { speed = event.target.value; if (timer !== null) { pause(); start(); } } });
main.addEventListener('click', event => {
 const button = event.target.closest('[data-action]');
 if (!button || !active) return;
 const chosen = Number(button.dataset.index);
 switch (button.dataset.action) {
  case 'play':
   if (timer !== null) { pause(); return; }
   if (index === getSteps(active,scenario).length-1) index = 0;
   start(); draw(); return;
  case 'answer': {
   const correct = chosen === active.quiz[2];
   main.querySelectorAll('[data-action="answer"]').forEach(option => { option.setAttribute('aria-pressed', option === button); option.classList.remove('correct','incorrect'); });
   button.classList.add(correct ? 'correct' : 'incorrect');
   const feedback = $('#feedback');
   feedback.textContent = correct ? `正确。${active.quiz[3]}` : '这个选项不符合刚才的现象。试着回放对应步骤，再选一次。';
   feedback.dataset.result = correct ? 'correct' : 'incorrect';
   if (correct) { done.add(active.id); store('netlab.done.v1',[...done]); renderNav(); }
   return;
  }
  case 'prev': pause(); index--; break;
  case 'next': pause(); index++; break;
  case 'reset': pause(); index = 0; break;
  case 'seek': pause(); index = chosen; break;
  case 'variant': pause(); scenario = chosen; index = 0; break;
 }
 draw();
});
window.addEventListener('hashchange', () => route());
route(true);