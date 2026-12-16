'use strict';
/* 반도체설비보전 수업 화면에 주차 자료를 잇는다(semi-weeks.js 다음에 부른다. AI 활용 리터러시 ai-weeks-view.js 를 본뜸).
   - 주가 시작하는 장 머리글에 「N주」가 없으면 붙인다 → 작업표·이동 띠의 ?w=N 이 그 장을 연다.
   - 슬라이드 아래에 지금 장의 주 시범(유인물의 받는 자료와 풀이 예제)과 그 주 유인물·확인 연습·보충지·파일 과제 단추.
   - 주마다 확인 연습 두 문항(#practice-wN). 한 번 고르면 채점하고 다시 고를 수 없다.
   자동 생성 데이터: _작업/실습파일검증/유인물원고/semiconductor_weeks.py */
(() => {
  const W = window.semiWeeks;
  const box = document.getElementById('slides');
  const file = location.pathname.split('/').pop() || 'index.html';
  const MOD = W && W.mods[file];
  if (!W || !MOD || !box) return;
  const HB = W.base + 'handout/';
  const [m, a, b] = MOD, pad = w => String(w).padStart(2, '0'), weeks = [];
  for (let w = a; w <= b; w++) weeks.push(w);
  const arts = [...box.querySelectorAll('article')];

  const css = document.createElement('style');
  css.textContent = '.wk-demo{margin:1rem 0;padding:.8rem;border:1px solid #c8d2da;border-radius:.5rem;background:#fbfcfd}.wk-demo h3{margin:.2rem 0 .4rem}'
    + '.wk-demo figure{margin:.4rem auto!important;max-width:100%!important}.wk-demo svg{max-width:100%;height:auto;display:block}.wk-demo table{border-collapse:collapse;width:100%;margin:.4rem 0}'
    + '.wk-demo th,.wk-demo td{border:1px solid #9aa7b2;padding:.25rem .4rem;text-align:left}.wk-demo td.c,.wk-demo th.c{text-align:center}.wk-demo .hd-two{display:grid;gap:.7rem;align-items:start}.wk-demo .hd-two>*,.wk-demo figure{min-width:0}'
    + '.wk-demo .hd-cap{font-weight:700;margin:.2rem 0}.wk-demo .hd-n{display:inline-block;min-width:1.4em;font-weight:700}.wk-demo .hd-kind{font-style:normal;font-size:.85em;border:1px solid #9aa7b2;border-radius:.3rem;padding:0 .3rem;margin-left:.3rem}'
    + '.wk-demo .hd-tbl{overflow-x:auto}.wk-links{display:flex;flex-wrap:wrap;gap:.5rem;margin:.7rem 0}.wk-links a{padding:.3rem .6rem;border:1px solid #9aa7b2;border-radius:.4rem;text-decoration:none}'
    + '#practice{margin:1rem 0}#practice .wk-q{border-top:1px solid #c8d2da;padding-top:.6rem;margin-top:.6rem}#practice .wk-q.now{background:#f0f5f8;border-radius:.4rem;padding:.6rem}'
    + '#practice .row{display:flex;flex-wrap:wrap;gap:.4rem;margin:.3rem 0}#practice button{padding:.4rem .7rem}#practice button.ok{background:#1d6b3a;color:#fff;border-color:#1d6b3a;opacity:1}#practice button.no{background:#a33;color:#fff;border-color:#a33;opacity:1}'
    + '.wk-sheets{margin:.4rem 0}@media (max-width:820px){.wk-demo .hd-two{grid-template-columns:1fr!important}.wk-demo figure{width:auto!important}}'
    + '@media print{#practice,.wk-links,.wk-demo,.wk-sheets{display:none!important}}';
  css.textContent += '@media print{body.slide-activity-page #slide-activity-record .elsl,body.slide-activity-page #slide-activity-record figure,body.slide-activity-page #slide-activity-record .hd-ref{display:block!important}body.slide-activity-page #slide-activity-record table{width:100%;break-inside:avoid}body.slide-activity-page #slide-activity-record .hd-two{display:block!important}}';
  document.head.append(css);

  /* 주가 시작하는 장 머리글에 「N주 · 」(고정된 장만. 그려 넣는 장은 수업 파일의 장 제목에 이미 있다) */
  for (const w of weeks) {
    const s = arts[(W.start[w] || 1) - 1]; if (!s) continue;
    const h = s.querySelector('h3,h4');
    if (h && !/\d+\s*주/.test(h.textContent)) h.textContent = w + '주 · ' + h.textContent;
  }

  const task = (W.task && W.task[file]) || {};
  const taskOf = w => task[w] || '#assignment';
  const strip = document.createElement('nav'); strip.className = 'wk-links'; strip.setAttribute('aria-label', '이번 주 자료');
  const demo = document.createElement('section'); demo.className = 'wk-demo'; demo.setAttribute('aria-label', '이번 주 시범');
  box.after(strip, demo);

  const sec = document.createElement('section'); sec.id = 'practice';
  sec.innerHTML = '<h2>주차별 확인 연습</h2><p>주마다 두 문항입니다. 한 번 고르면 바로 채점되고 다시 고를 수 없습니다. 틀린 문항은 해설을 읽고 그 주 유인물로 돌아가세요.</p>';
  const groups = {};
  for (const w of weeks) {
    const g = document.createElement('div'); g.className = 'wk-q'; g.id = 'practice-w' + w; groups[w] = g;
    const h = document.createElement('h3'); h.textContent = w + '주 확인 연습'; g.append(h);
    const go = document.createElement('p');
    go.innerHTML = `<a href="${HB}w${pad(w)}.html">${w}주 유인물</a> · <a href="${HB}m${m}-plus.html">보충지 ${m}</a>`; g.append(go);
    (W.practice[w] || []).forEach((p, i) => {
      const item = document.createElement('div');
      const q = document.createElement('p'); const qb = document.createElement('b'); qb.textContent = (i + 1) + '. ' + p.q; q.append(qb); item.append(q);
      const row = document.createElement('div'); row.className = 'row'; item.append(row);
      const out = document.createElement('p'); out.setAttribute('role', 'status');
      p.o.forEach((o, k) => {
        const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = o;
        btn.onclick = () => {
          row.querySelectorAll('button').forEach((x, j) => { x.disabled = true; if (j === p.k) x.classList.add('ok'); });
          if (k !== p.k) btn.classList.add('no');
          out.textContent = (k === p.k ? '맞았습니다. ' : '아쉬워요. 정답은 「' + p.o[p.k] + '」. ') + p.why;
        };
        row.append(btn);
      });
      item.append(out); g.append(item);
    });
    sec.append(g);
  }
  (document.getElementById('worksheet') || document.getElementById('assignment') || demo.nextSibling || demo).before(sec);
  if (!sec.isConnected) demo.after(sec);
  const nav = document.querySelector('header nav');
  if (nav) {
    const pr = document.createElement('a'); pr.href = '#practice'; pr.textContent = '주차 확인 연습'; nav.append(pr);
    const hw = document.createElement('p'); hw.className = 'wk-sheets';
    hw.innerHTML = '<b>주차 유인물(A4)</b> ' + weeks.map(w => `<a href="${HB}w${pad(w)}.html">${w}주</a>`).join(' · ') + ` · <a href="${HB}m${m}-plus.html">보충지 ${m}</a>`;
    nav.after(hw);
  }

  let shown = 0;
  function setWeek(w) {
    if (w === shown) return; shown = w;
    strip.innerHTML = `<a href="${HB}w${pad(w)}.html">${w}주 유인물</a><a href="#practice-w${w}">${w}주 확인 연습</a><a href="${HB}m${m}-plus.html">보충지 ${m}</a><a href="${taskOf(w)}">파일 과제</a><a href="${overall}">필기·실기 전체 장 순서</a>`;
    const d = W.demo[w];
    demo.innerHTML = '';
    if (d) {
      const h = document.createElement('h3'); h.textContent = (w>=5 ? '응용 · ' : '') + d.h;
      const p = document.createElement('p'); p.textContent = d.p;
      const body = document.createElement('div'); body.innerHTML = d.html;
      if(w===6) {
        const table = document.createElement('div');
        table.innerHTML = W.demo[5].html;
        const values = table.querySelector('.hd-ref table');
        values.createCaption().textContent='S2 가상 기록 · 5주와 같은 자료';
        body.querySelector('.hd-ref').append(values);
      }
      body.querySelectorAll('table').forEach(t => { const wrap = document.createElement('div'); wrap.className = 'hd-tbl'; t.before(wrap); wrap.append(t); });
      demo.append(h, p, body);
    }
    for (const k in groups) groups[k].classList.toggle('now', +k === w);
  }
  /* 지금 장 번호: 고정된 장은 보이는 article, 그려 넣는 장은 「n / 전체」 글 */
  function index() {
    if (arts.length) return arts.findIndex(s => !s.hidden && s.offsetParent !== null);
    const pos = document.getElementById('position') || document.getElementById('count');
    const mm = pos && pos.textContent.match(/(\d+)\s*\/\s*\d+/);
    return mm ? +mm[1] - 1 : -1;
  }
  const params=new URLSearchParams(location.search);
  const counter=box.querySelector('#position,#count');
  const slideCount=arts.length || Number((counter?.textContent || '').split('/')[1]);
  const overall='https://hongyul67-cpu.github.io/semicon-maintenance-master/slide-order.html';
  function weekOf(i){
    return weeks.filter(w => (W.start[w] || 1) - 1 <= i).at(-1) || a;
  }
  function address(i, pane){
    const url = new URL(location.pathname, location.href);
    url.searchParams.set('slide',i+1);
    if(pane) url.searchParams.set('activity',pane);
    url.hash='slides'; return url.href;
  }
  // 설명 장과 학생 활동지가 같은 단면 또는 S1 표 및 같은 복습 질문을 사용한다.
  const reviewItems = [
  [
    "B의 층 수는 어떻게 달라졌나요? 다른 예에서 앞뒤 단면에서 층 수가 같다면 아무 공정도 일어나지 않았다고 말할 수 있을까요?",
    "그림의 B는 산화막과 실리콘 두 층에서 실리콘 한 층이 됩니다. 반면 층 수가 같아도 공정이 없었다고 볼 수는 없습니다. 예를 들어 노광하면 빛 받은 감광액의 성질이 바뀝니다."
  ],
  [
    "식각과 애싱은 둘 다 덜어 내는 공정입니다. 무엇을 덜어 내는지로 어떻게 구별할까요?",
    "이 예에서 식각은 드러난 산화막을, 애싱은 보호를 마친 감광액을 제거합니다. B에서 산화막이 사라지고 실리콘만 남는 변화는 식각입니다."
  ],
  [
    "세정을 맨 앞에 두는 까닭은 무엇일까요? 표면에 먼지가 남으면 다음 층이 어떻게 될지 생각해 보세요.",
    "표면에 먼지가 남으면 막이 고르게 형성되지 않을 수 있어 먼저 이물질을 없앱니다. 그림처럼 이어진 산화막을 만들기 위한 준비입니다."
  ],
  [
    "노광을 건너뛰고 현상하면 A와 B의 감광액은 어떻게 될까요?",
    "이 그림의 양성 감광액은 빛을 받아야 현상액에 잘 녹습니다. 노광하지 않으면 A와 B 모두 감광액이 남아 B의 산화막이 드러나지 않습니다."
  ],
  [
    "B의 층 수와 두께는 같고 맨 위층 무늬만 바뀌었습니다. 어떤 종류의 변화인가요?",
    "B는 앞뒤 모두 세 층입니다. 맨 위의 점무늬 감광액이 노광 뒤 교차 무늬로 바뀌었습니다. 빛을 받아 감광액의 성질이 달라진 것으로, 층을 더하거나 덜어 낸 예가 아닙니다."
  ],
  [
    "짝의 순서도에서 어느 단계 뒤부터 단면이 예시와 달라지나요?",
    "④ 자리에서 노광 대신 식각이 먼저 나옵니다. B도 아직 감광액으로 덮여 있어 산화막은 그대로이고 감광액도 빛을 받지 않았습니다. ④~⑥은 노광 → 현상 → 식각 순으로 고칩니다."
  ],
  [
    "압축 공기로 미는 실린더와 챔버의 기체를 빼는 펌프를 구별하는 단서는 무엇인가요?",
    "C가 있는 선은 압축 공기를 실린더로 보내 움직임을 만듭니다. P가 있는 선은 챔버에서 배기 펌프 쪽으로 기체를 뺍니다. 화살표의 방향과 도착점을 봅니다."
  ],
  [
    "F는 가스를 어디로 공급하는지 보고, C는 공기가 무엇을 움직이는지 확인하세요.",
    "F가 있는 선은 질소를 챔버로 보냅니다. C가 있는 선의 압축 공기는 문을 움직이는 실린더로 갑니다. F는 유량, C는 공급 압력을 읽는 계기입니다."
  ],
  [
    "500이라는 숫자만 메모하면 어떤 정보를 잃나요?",
    "어느 계기의 무슨 양을 언제 어떤 단위로 읽었는지 알 수 없습니다. S1의 C, 09:00, 공급 공기 게이지압력 500 kPa로 적어야 480~520 kPa와 비교할 수 있습니다."
  ],
  [
    "각각 다른 시각에 어긋난 두 계기가 같은 원인을 가리킨다고 말할 수 있나요?",
    "단정할 수 없습니다. S1의 C는 09:05에 470 kPa로 낮아졌다가 09:10에 495 kPa로 돌아왔지만 P는 09:10에 23 Pa로 상한 12 Pa를 넘었습니다. 시점도 관찰량도 다릅니다."
  ],
  [
    "가능한 설명 둘 중 하나를 가르는 자료를 고르고, 어떤 결과면 판단을 바꿀지 말해 보세요.",
    "S1의 09:10 P 표시 23 Pa를 같은 시각과 위치의 독립 압력 기록과 대조합니다. 그 기록도 높으면 실제 압력 상승을, 8~12 Pa라면 표시 차이를 먼저 검토합니다. 부품 고장까지 확정할 수는 없습니다."
  ],
  [
    "공압 표시가 돌아온 뒤에도 남겨야 할 기록은 어느 행·시각인가요?",
    "S1의 C 행에서 09:05에 470 kPa로 하한 480 kPa보다 10 kPa 낮았고 09:10에 495 kPa로 돌아왔습니다. 마지막 값만 남기면 중간의 이탈이 사라집니다."
  ]
];
  function addReview(stage, week, index, prompt) {
    const pair = reviewItems[index+(m===2 ? 6 : 0)];
    prompt.hidden = true;
    stage.querySelectorAll('.semi-review-box,.semi-evidence').forEach(n => n.remove());
    const evidence = document.createElement('div');
    evidence.className = 'semi-evidence';
    if(week<=4) {
      const data = document.createElement('div');
      const sample = week===3 && index===4 ? 1 : week;
      data.innerHTML = W.demo[sample].html;
      const ref = data.querySelector('.hd-ref');
      const svg = ref.querySelector('svg');
      if(week===3 && index===4) {
        // 노광 전후에는 식각 예와 달리 A와 B 모두 세 층이다.
        ref.querySelector('.hd-cap').textContent='노광 전후의 단면 · 마스크로 A를 가리고 B에 빛을 비춘 경우';
        svg.setAttribute('aria-label','앞뒤 세 층 중 B의 맨 위 감광액 무늬만 점에서 교차선으로 바뀐 단면');
        const layer = (x, y, material) => {
          const rect = svg.querySelector('rect[x="110"][y="54"]').cloneNode(true);
          rect.setAttribute('x',x);
          rect.setAttribute('y',y);
          rect.setAttribute('fill','url(#'+material+')');
          svg.append(rect);
        };
        layer(210,54,'pr');
        layer(510,66,'ox');
        layer(510,54,'prx');
      }
      // 원장과 시범이 같은 SVG를 사용해도 각자의 범례와 무늬를 참조한다.
      svg.querySelectorAll('pattern[id]').forEach(p=>{
        const old=p.id;
        p.id='semi-'+index+'-'+old;
        svg.querySelectorAll('[fill="url(#'+old+')"]').forEach(n=>n.setAttribute('fill','url(#'+p.id+')'));
      });
      evidence.append(ref);
    } else {
      evidence.append(document.querySelector('#worksheet table').cloneNode(true));
    }
    const help = document.createElement('p');
    help.className = 'semi-zoom';
    help.textContent = '그림이나 표가 넓으면 좌우로 밀어 보세요.';
    evidence.prepend(help);
    stage.append(evidence);
    const area = document.createElement('div');
    area.className = 'semi-review-box';
    const question = document.createElement('p');
    question.className = 'prompt';
    question.textContent = pair[0];
    const reason = document.createElement('p');
    reason.className = 'semi-review-reason';
    reason.textContent = pair[1];
    const controls = document.createElement('div');
    controls.append(question);
    function toggle(host, target, name, after, id) {
      const button = document.createElement('button');
      button.type = 'button';
      target.id = 'semi-review-' + index + '-' + id;
      button.setAttribute('aria-controls', target.id);
      const show = open => {
        target.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? after : name;
      };
      show(false);
      button.addEventListener('click', () => {
        show(target.hidden);
        if (target.hidden && id === 'q') hideReason(false);
      });
      host.append(button, target);
      return show;
    }
    const hideReason = toggle(controls, reason, '근거 보기', '근거 닫기', 'why');
    toggle(area, controls, '같이 복습하자', '복습 닫기', 'q');
    stage.append(area);
  }
  const reviewStyle = document.createElement('style');
  reviewStyle.textContent = '.semi-review-box{margin:.8rem 0;overflow-wrap:anywhere}.semi-review-box [hidden]{display:none!important}.semi-review-box button{font:inherit;font-weight:700;background:#126760;color:#fff;border:0;border-radius:.45rem;min-height:44px;padding:.5rem .85rem}.semi-review-box .prompt{font-weight:700}.semi-review-reason{border-left:4px solid #126760;padding:.5rem .8rem;background:#eef7f4;color:#183432}@media print{.semi-review-box{display:none}}';
  reviewStyle.textContent += `
    body.slide-activity-page #slide-activity-record .hd-two{display:grid;gap:.6em;align-items:start}
    body.slide-activity-page #slide-activity-record .hd-two>*{min-width:0}
    body.slide-activity-page #slide-activity-record table{width:100%;border-collapse:collapse;overflow-wrap:anywhere}
    @media screen and (max-width:820px){
      body.slide-activity-page #slide-activity-record{padding:.3rem}
      body.slide-activity-page #slide-activity-record section{min-width:0;padding:.6rem;overflow-wrap:anywhere}
      body.slide-activity-page #slide-activity-record .hd-two{grid-template-columns:minmax(0,1fr)!important}
      body.slide-activity-page #slide-activity-record .wk-wide{max-width:100%;overflow-x:auto}
      body.slide-activity-page #slide-activity-record th,body.slide-activity-page #slide-activity-record td{padding:.2em;word-break:normal}
      body.slide-activity-page #slide-activity-record figure{max-width:100%;overflow-x:auto}
    }
    @media print{
      body.slide-activity-page #slide-activity-record{padding:0;margin:0;font:10pt/1.3 "Malgun Gothic",sans-serif}
      body.slide-activity-page #slide-activity-record h1{font-size:15pt;margin:0 0 2mm}
      body.slide-activity-page #slide-activity-record section{padding:2mm;margin:2mm 0;border-radius:1mm}
      body.slide-activity-page #slide-activity-record p{margin:1.5mm 0}
      body.slide-activity-page #slide-activity-record th,body.slide-activity-page #slide-activity-record td{padding:.8mm 1.2mm}
      body.slide-activity-page #slide-activity-record .wk-swipe{display:none}
    }`;

  reviewStyle.textContent += `
    #slides #ask[hidden],#slides .prompt[hidden]{display:none!important}
    .semi-evidence{margin:1rem 0;max-width:100%;color:#132c3f;background:#fff;border:1px solid #bccedb;border-radius:.5rem;padding:.6rem;overflow:auto}
    .semi-evidence .hd-cap,.semi-evidence caption{font:600 1rem/1.5 system-ui;text-align:left;margin:0 0 .6rem}
    .semi-evidence .hd-ref{display:block!important;padding:0;margin:0;border:0;color:inherit}
    .semi-evidence figure{width:auto!important;max-width:100%!important;margin:0 auto!important}
    .semi-evidence svg{display:block;width:100%;min-width:480px;max-width:740px;height:auto;margin:0 auto}
    .semi-evidence table{border-collapse:collapse;width:100%;min-width:400px;font-size:1rem}
    .semi-evidence :is(th,td){border:1px solid #879dad;color:#132c3f;background:#fff;padding:.3em;text-align:center}
    .semi-evidence th{background:#eaf3fb}
    .semi-zoom{display:none}
    @media screen and (max-width:640px){.semi-zoom{display:block;color:#385674;font:.9rem/1.4 system-ui;margin:0 0 .4rem}.semi-evidence{padding:.4rem}}
    @media print{.semi-evidence{overflow:visible;margin:0;padding:2mm}.semi-evidence svg,.semi-evidence table{min-width:0;max-height:88mm}.semi-evidence :is(td,th,caption,.hd-cap){font-size:10pt}}
  `;
  document.head.append(reviewStyle);
  let displayed = -1;
  function activity(i){
    if(displayed===i || !box.isConnected) return;
    const visible=arts.length?arts[i]:box.querySelector('.slide');
    const ask=visible.querySelector('.prompt,#ask,#prompt') || visible.querySelector(':scope > p:last-of-type');
    if(!ask) return;
    displayed=i;
    const week=weekOf(i);
    addReview(visible,week,i,ask);
    if(!window.SlideActivity) return;
    const prev=box.querySelector('.slide-activity-nav');if(prev) prev.remove();
    const nodes=[visible.querySelector('.semi-evidence')];
    window.SlideActivity.mount({
      key:'semiconductor/'+file+'/'+(i+1), title:visible.querySelector('h3').textContent, current:true,
      url:address(i),source:nodes,
      questions:[visible.querySelector(".semi-review-box .prompt").textContent,'짝과 대조한 단면·그림·기록에서 같은 위치, 기호 또는 값을 한 가지 적고 그 근거를 설명하세요.'],
      items:[{label:'필기·실기 전체 장 순서',url:overall},
             {label:'응용 · '+week+'주 유인물',url:HB+'w'+pad(week)+'.html'},
             {label:week+'주 짝 응용 과제',url:HB+'class-w'+pad(week)+'.html#practice'},
             {label:'응용 · 해당 모듈 보충 유인물',url:HB+'m'+m+'-plus.html'}],
      anchor:visible,where:'afterend'
    });
  }
  const core=document.createElement('script');
  core.src=['','localhost','127.0.0.1'].includes(location.hostname)?'../links/slide-activity.js':'https://hongyul67-cpu.github.io/links/slide-activity.js';
  core.onload=()=>{displayed=-1;sync();};document.head.append(core);
  function sync() {
    const i = index();
    if (i < 0) return;
    setWeek(weekOf(i));
    activity(i);
  }
  new MutationObserver(sync).observe(box, {attributes: true, childList: true, characterData: true, subtree: true});
  const requestedWeek=Number(params.get('w'));
  const requestedSlide=Number(params.get('slide'));
  const target=Number.isInteger(requestedSlide) && requestedSlide>=1 && requestedSlide<=slideCount ? requestedSlide-1 :
    (requestedWeek>=a && requestedWeek<=b ? (W.start[requestedWeek] || 1)-1 : 0);
  const next=document.getElementById('next');
  for(let i=index(); i<target && next && !next.disabled; i++) next.click();
  sync();
})();
