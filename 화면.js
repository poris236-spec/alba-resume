const K = 'alba-resume', $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const blank = () => ({ step: 0, job: '', kind: '', shop: '', read: '', duty: [], name: '', tel: '', birth: '', email: '', addr: '', photo: '', wage: '', cert: [{ name: '', date: '', org: '' }], days: [], from: '', to: '', timeNote: '', start: '', edu: [{ school: '', from: '', to: '', major: '', state: '' }], had: null, career: [{ place: '', from: '', to: '', work: [] }], acts: {}, actFree: '', reasons: [], reasonFree: '', promises: [], memo: '', out: null, hist: [], exWho: '', mode: '', post: '', chk: { job: '', kind: '', shop: '', read: '', duty: [], post: '', text: '' }, left: [], missDuty: [] });
// 이력서 내용은 이 탭에만 둔다(탭을 닫으면 사라짐). PC방 같은 공용 PC에 남지 않게 하려는 것이다.
let S = blank(), edit = null;
try { S = { ...S, ...JSON.parse(sessionStorage.getItem(K + '3') || '{}') }; } catch { }
const save = () => { try { sessionStorage.setItem(K + '3', JSON.stringify(S)); } catch { } };
let paid = false;
// 열쇠 하나로 20번 뽑는다. 워드 저장이나 PDF·인쇄를 누를 때마다 1번이 든다.
const MAX = 20, order = () => (localStorage.getItem(K + '-key') || '').trim().split('.')[0];
const used = () => { try { return JSON.parse(localStorage.getItem(K + '-used') || '{}'); } catch { return {}; } };
const count = () => (used()[order()] || { n: 0 }).n;
const note = n => { const u = used(); u[order()] = { n }; localStorage.setItem(K + '-used', JSON.stringify(u)); paper(); };
// 서버 주소가 있으면 횟수를 서버에서 세고, 브라우저에는 화면에 보일 숫자만 적어 둔다
const SERVER = typeof SERVER_URL === 'string' ? SERVER_URL : '';
async function ask(q = '') {
  try {
    const r = await (await fetch(`${SERVER}?o=${await keyId(localStorage.getItem(K + '-key') || '')}${q}`, { signal: AbortSignal.timeout(15000) })).json();
    if (r.n != null) note(r.n);
    return r;
  } catch { return null; }
}
let busy = false;
async function spend() {
  if (SERVER) {
    if (busy) return false;
    busy = true; say('횟수를 확인하고 있습니다.');
    const r = await ask('&s=1'); busy = false;
    if (!r || r.n == null) { say('횟수 서버에 연결하지 못했습니다. 인터넷을 확인하고 다시 눌러 주십시오.'); return false; }
    if (!r.ok) { S.mode = 'pay'; draw(1); return false; }
    return true;
  }
  if (count() >= MAX) { S.mode = 'pay'; draw(1); return false; }
  note(count() + 1); return true;
}

const STEPS = ['일할 곳', '내 정보', '학력', '경험', '지원 이유', '이력서'];
const ICON = {
  편의점: '<path d="M6 18h32l-3-9H9zM9 18v18h26V18M17 36V25h10v11"/>',
  카페: '<path d="M9 16h22v11a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9zM31 19h3a4 4 0 0 1 0 9h-3M16 5v5M24 5v5"/>',
  패스트푸드: '<path d="M8 19a14 10 0 0 1 28 0zM7 25h30M9 31h26a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z"/>',
  '매장 판매': '<path d="M10 15h24l2 22H8zM16 19v-6a6 6 0 0 1 12 0v6"/>',
  PC방: '<path d="M6 9h32v21H6zM15 37h14M22 30v7"/>',
  영화관: '<path d="M6 13h32v6a3 3 0 0 0 0 6v6H6v-6a3 3 0 0 0 0-6zM28 13v18"/>',
  물류: '<path d="M6 14l16-7 16 7v17l-16 7-16-7zM6 14l16 7 16-7M22 21v17"/>',
  '학원 보조': '<path d="M22 12c-4-3-9-4-15-4v24c6 0 11 1 15 4 4-3 9-4 15-4V8c-6 0-11 1-15 4zM22 12v24"/>',
  사무보조: '<path d="M11 6h15l8 8v24H11zM26 6v8h8M17 22h11M17 29h11"/>',
  '행사 스태프': '<path d="M12 6v32M12 8h22l-5 7 5 7H12"/>',
  배달: '<circle cx="12" cy="33" r="5"/><circle cx="33" cy="33" r="5"/><path d="M17 33h11l-4-16h6M7 21h12v7H7z"/>',
  공장: '<path d="M6 37V20l10 6v-6l10 6V8h8v29zM13 32h3M21 32h3"/>',
  놀이공원: '<circle cx="22" cy="19" r="12"/><path d="M22 7v24M10 19h24M14 11l16 16M30 11L14 27M22 31l-7 8h14z"/>',
  '호텔·연회장': '<path d="M7 31a15 15 0 0 1 30 0zM5 36h34M22 16v-4M19 11h6"/>',
  고객센터: '<path d="M8 26v-4a14 14 0 0 1 28 0v4M8 24h5v10H8zM31 24h5v10h-5zM34 34v3h-9"/>',
  '다른 일': '<circle cx="11" cy="22" r="2"/><circle cx="22" cy="22" r="2"/><circle cx="33" cy="22" r="2"/>',
  식당: '<path d="M12 6v11a4 4 0 0 0 8 0V6M16 21v17M30 38V6c-5 3-6 9-6 16h6"/>',
};
const chip = (g, v, on, label = v) => `<button class="chip" data-act="chip" data-g="${g}" data-v="${esc(v)}" aria-pressed="${on}">${label}</button>`;
const chips = (g, vals, sel) => `<div class="chips">${vals.map(v => chip(g, v, sel.includes(v))).join('')}</div>`;
// 생년월일: 일할 수 있는 나이(만 15세 이상)의 연도만 고르게 한다
function birth() {
  const a = (S.birth || S.bp || '--').split('-'), y = new Date().getFullYear() - 15;
  const sel = (i, unit, from, n, step) => `<select data-b="${i}" aria-label="태어난 ${unit}" style="flex:1;min-width:0"><option value="">${unit}</option>${Array.from({ length: n }, (_, j) => { const v = String(from + j * step).padStart(2, '0'); return `<option value="${v}"${a[i] === v ? ' selected' : ''}>${+v}${unit}</option>`; }).join('')}</select>`;
  return `<div>생년월일<span style="display:flex;gap:6px">${sel(0, '년', y, 62, -1)}${sel(1, '월', 1, 12, 1)}${sel(2, '일', 1, 31, 1)}</span></div>`;
}
const field = (k, label, o = '') => `<label>${label}<input data-k="${k}" value="${esc(S[k])}" ${o}></label>`;
const hours = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const timeSel = (k, label) => `<label>${label}<select data-k="${k}"><option value="">선택</option>${hours.map(h => `<option${S[k] === h ? ' selected' : ''}>${h}</option>`).join('')}</select></label>`;

const jobChips = sel => `<div class="jobs">${Object.keys(JOBS).map(j => chip('job', j, sel === j, `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[j]}</svg>${j}`)).join('')}</div>`;
// 지원할 곳 고르기. 처음부터 작성(S)과 이력서 검토(S.chk)가 같은 화면을 쓴다
const T = () => S.mode === 'check' ? S.chk : S;
const readOf = t => t.read ? JSON.parse(t.read) : { duty: [], want: [], bring: [] };
const duties = t => [...new Set([...JOBS[t.job].duty, ...((KINDS[t.job] || {})[t.kind] || {}).duty || [], ...readOf(t).duty])];
function takePost(t) { // 공고에서 새로 찾은 것이 있을 때만 바꿔, 손으로 고른 것을 덮지 않는다
  const r = t.post.trim() ? readPost(t.post) : null, now = r ? JSON.stringify(r) : '', old = readOf(t);
  if (now === t.read) return false;
  if (t.shop && t.shop === old.shop) t.shop = '';
  t.duty = t.duty.filter(d => !old.duty.includes(d)); t.read = now;
  if (r) {
    if (r.job && r.job !== t.job) { t.job = r.job; t.kind = ''; t.duty = []; }
    if (r.kind && r.job === t.job) t.kind = r.kind;
    if (r.shop) t.shop = r.shop;
    t.duty = [...new Set([...t.duty, ...r.duty])];
  }
  return true;
}
const pick = t => {
  const r = readOf(t), days = t.post.trim() ? compareTime(t.post, '').rows.map(x => `${x.d} ${x.need}`).join(', ') : '';
  const rows = [['하는 일', r.duty.join(', ')], ['시간', days], ['원하는 사람', r.want.join(', ')], ['준비할 것', r.bring.join(', ')]].filter(x => x[1]);
  return (t.post.trim() ? `<div class="box"><h3>공고에서 찾은 것</h3>${rows.length ? `<table class="res">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table>` : '<p class="ex">찾은 것이 없습니다. 아래에서 고르십시오.</p>'}</div>` : '')
    + `<h2>일할 곳</h2>${jobChips(t.job)}${t.job ? `${KINDS[t.job] ? `<h2>어떤 ${JOBS[t.job].at}입니까? <small>고르면 문장이 그에 맞게 나옵니다</small></h2>${chips('kind', Object.keys(KINDS[t.job]), [t.kind])}` : t.job === '다른 일' ? `<label>어떤 곳입니까?<input data-p="kind" value="${esc(t.kind)}" placeholder="예: 세차장, 꽃집, 도서관"></label>` : ''}
    <label>업체명<input data-p="shop" value="${esc(t.shop)}"></label><h2>지원하는 일 <small>여러 개 선택</small></h2>${chips('duty', duties(t), t.duty)}` : ''}`;
};
const picker = t => `<label>채용공고<textarea data-p="post" placeholder="채용공고를 복사해 붙여넣으면 가게와 하는 일을 찾습니다">${esc(t.post)}</textarea></label><div id="pick">${pick(t)}</div>`;
const PAGE = [
  () => `<h1>어디에 지원합니까?</h1>${picker(S)}`,
  () => `<h1>기본 정보</h1>
   <div class="two">${field('name', '이름', 'autocomplete="name"')}${birth()}</div>
   <div class="two">${field('tel', '연락처', 'type="tel" autocomplete="tel"')}${field('email', '이메일', 'type="email" autocomplete="email"')}</div>
   ${field('addr', '주소', 'autocomplete="street-address"')}
   <p class="pick">${S.photo ? `<img src="${S.photo}" alt="증명사진">` : ''}<label class="file">${S.photo ? '사진 바꾸기' : '사진 추가'}<input type="file" id="photo" data-photo accept="image/*"></label>${S.photo ? '<button class="mini" data-act="nophoto">지우기</button>' : ''}</p>
   <h2>일할 수 있는 요일</h2><div class="chips days">${'월화수목금토일'.split('').map(d => chip('days', d, S.days.includes(d))).join('')}</div>
   <div class="two">${timeSel('from', '시작 시간')}${timeSel('to', '끝 시간')}</div>
   ${field('timeNote', '요일마다 다르면 직접 입력', 'placeholder="예: 일요일은 12시부터"')}
   <div class="two">${field('start', '시작 가능일', 'type="date"')}${field('wage', '희망 시급 (선택)', 'placeholder="예: 협의 가능"')}</div>`,
  () => `<h1>학력과 자격증</h1>
   ${S.edu.map((e, i) => `<div class="box"><h3>학교 ${i + 1}</h3><div class="two"><input data-e="${i}.school" value="${esc(e.school)}" placeholder="학교 이름" aria-label="학교 이름"><input data-e="${i}.major" value="${esc(e.major)}" placeholder="전공 (없으면 비움)" aria-label="전공"></div>
     <div class="two"><label>입학<input type="month" data-e="${i}.from" value="${esc(e.from)}"></label><label>졸업 (예정)<input type="month" data-e="${i}.to" value="${esc(e.to)}"></label></div>
     <div class="chips" style="margin-top:12px">${['재학', '휴학', '졸업 예정', '졸업', '중퇴'].map(v => chip('state.' + i, v, e.state === v)).join('')}</div>
     ${S.edu.length > 1 ? `<p><button class="mini" data-act="rdel" data-g="edu" data-i="${i}">지우기</button></p>` : ''}</div>`).join('')}<p><button class="mini" data-act="radd" data-g="edu">학교 추가</button></p>
   <h2>자격증 <small>없으면 넘어가기</small></h2>${S.cert.map((c, i) => `<div class="box"><div class="two"><input data-r="${i}.name" value="${esc(c.name)}" placeholder="예: 운전면허 2종 보통" aria-label="자격증 이름"><input data-r="${i}.org" value="${esc(c.org)}" placeholder="발급 기관" aria-label="발급 기관"></div>${S.cert.length > 1 ? `<p><button class="mini" data-act="rdel" data-g="cert" data-i="${i}">지우기</button></p>` : ''}</div>`).join('')}<p><button class="mini" data-act="radd" data-g="cert">자격증 추가</button></p>`,
  () => `<h1>일해 본 적이 있습니까?</h1>
   <div class="chips">${chip('had', '1', S.had === true, '있음')}${chip('had', '0', S.had === false, '처음')}</div>
   ${S.had === true ? S.career.map((c, i) => `<div class="box"><h3>일한 곳 ${i + 1}</h3>
     <input data-c="${i}.place" value="${esc(c.place)}" placeholder="업체명" aria-label="업체명">
     <div class="two"><label>시작<input type="month" data-c="${i}.from" value="${esc(c.from)}"></label><label>끝<input type="month" data-c="${i}.to" value="${esc(c.to)}"></label></div>
     <h2>한 일</h2>${chips('work.' + i, [...new Set([...duties(S), '계산', '홀 서빙', '손님 응대', '매장 청소', '포장', '배달', ...c.work])], c.work)}<label>기타 (직접 적기)<input data-c="${i}.etc" value="${esc(c.etc || '')}" placeholder="예: 재고 확인, 발주"></label>
     ${S.career.length > 1 ? `<p><button class="mini" data-act="cdel" data-i="${i}">지우기</button></p>` : ''}</div>`).join('') + '<p><button class="mini" data-act="cadd">일한 곳 추가</button></p>' : ''}
   ${S.had !== null ? `<h2>이런 일을 해 봤습니까? <small>없으면 넘어가기</small></h2>${chips('acts', Object.keys(PLACES), Object.keys(S.acts))}
     ${Object.keys(S.acts).map(p => `<div class="box"><h3>${p}에서 맡은 일</h3>${chips('role.' + p, Object.keys(ROLES), S.acts[p])}</div>`).join('')}
     <label>그 밖의 경험<textarea data-k="actFree" placeholder="예: 축제 부스에서 음료를 팔았습니다.">${esc(S.actFree)}</textarea></label>` : ''}`,
  () => `<h1>왜 지원합니까?</h1>${chips('reasons', REASONS.filter(r => JOBS[S.job].guest || !/자주|사람/.test(r)), S.reasons)}
   <label>다른 이유<input data-k="reasonFree" value="${esc(S.reasonFree)}"></label>
   <h2>일할 때 지킬 것</h2>${readOf(S).want.length ? `<p class="ex">공고에서 원하는 사람: ${readOf(S).want.join(', ')}</p>` : ''}${chips('promises', Object.keys(PROMISES), S.promises)}
   <h2>나를 몇 마디로 적기 <small>쉼표로 나눠 세 가지까지 짧게 적으면 자기소개 문장이 됩니다</small></h2><textarea data-k="memo" maxlength="60" aria-label="나를 몇 마디로 적기" placeholder="예: 성실함, 책임감, 친절함">${esc(S.memo)}</textarea><p class="ex">${S.job} 지원에 좋게 보이는 말: ${WORDS[S.job] || WORDS['다른 일']}</p>`,
  () => {
    if (!S.out) return '<h1>이력서</h1><p>지원 이유에서 이력서 만들기를 누르면 나옵니다.</p>';
    const who = S.exWho || (S.had ? '경력' : '첫');
    const sec = (k, title) => `<h2>${title}${k === 's' ? ' <small>오른쪽 이력서에서 바로 수정 가능</small>' : ''}</h2>${S.out[k].map((x, i) => edit === k + i
      ? `<div class="line"><textarea id="ed" aria-label="문장">${esc(x.t)}</textarea><p style="margin:8px 0 0"><button class="mini" data-act="esave" data-w="${k}.${i}">저장</button><button class="mini" data-act="ecancel">취소</button></p></div>`
      : `<div class="line">${x.from && x.from !== x.t ? `<p class="old">${esc(x.from)}</p>` : ''}<p>${esc(x.t)}</p>${x.why && x.t !== x.from ? `<p class="ex">${esc(x.why)}</p>` : ''}<button class="mini" data-act="edit" data-w="${k}.${i}">고치기</button>${x.alt.length > 1 ? `<button class="mini" data-act="alt" data-w="${k}.${i}">${!x.from ? '다른 문장' : x.t === x.from ? '고친 문장' : '원래대로'}</button>` : ''}<button class="mini" data-act="del" data-w="${k}.${i}">지우기</button></div>`).join('') || '<p class="ex">문장 없음</p>'}
      ${k === 's' ? `<div class="line"><b>몇 마디 적어 문장 만들기</b><textarea id="memo" aria-label="몇 마디 적기" placeholder="예: 체력 좋음, 카페에서 봉사한 경험"></textarea><p style="margin:8px 0 0"><button class="mini" data-act="memo">문장 만들기</button></p></div>` : ''}
      <details class="box" ${k === 'm' ? 'open' : ''}><summary>${title} 다른 안 ${opts(k).length}개</summary>${opts(k).map((o, i) => { const on = o.join(' ') === S.out[k].map(x => x.t).join(' '); return `<div class="line opt"><p><b>${i + 1}번</b> ${esc(o.join(' '))}</p><button class="mini" data-act="opt" data-g="${k}" data-i="${i}" ${on ? 'disabled' : ''}>${on ? '사용 중' : '이걸로 쓰기'}</button></div>`; }).join('')}</details>
      <details class="box"><summary>예문 보기</summary><p class="ex">가상 예시입니다. 내 경험과 맞는 것만 넣으십시오.</p>
      <div class="chips">${chip('exWho', '첫', who === '첫', '첫 지원')}${chip('exWho', '경력', who === '경력')}</div>
      ${EXAMPLES[S.job][who][title].filter(t => !S.out[k].some(x => x.t.includes(t))).map(t => `<div class="line" style="padding-left:0"><p>${t}</p><button class="mini" data-act="ex" data-g="${k}" data-v="${t}">추가</button></div>`).join('')}</details>`;
    const t = todo();
    return `<h1>문장을 확인하고 저장</h1><button class="mini" data-act="undo" ${S.hist.length ? '' : 'disabled'}>되돌리기</button>
     ${sec('m', '지원동기')}${sec('s', '자기소개')}
     ${S.post.trim() ? timeTable(compareTime(S.post, timeText(S))) : ''}
     ${t.length ? `<div class="todo"><b>확인할 것</b><ul>${t.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}`;
  },
];

const opts = k => k === 'm' ? motiveSets(S) : selfSets(S);
const tag = s => `<span class="tag t${s}">${s}</span>`;
const hourText = m => (m >= 60 ? Math.floor(m / 60) + '시간' : '') + (m % 60 ? ' ' + m % 60 + '분' : '');
function timeTable(t) {
  const lack = t.rows.reduce((n, r) => n + (r.miss || 0), 0), open = t.rows.some(r => r.state === '확인');
  return `<h2>공고 시간 비교</h2>` + (t.rows.length ? `<table class="res">${t.rows.map(r => `<tr><td>${r.d}</td><td>${r.need}</td><td>${tag(r.state)} ${esc(r.note)}</td></tr>`).join('')}</table>${lack ? `<p>${open ? '확인된 것만 ' : '합계 '}${hourText(lack)} 부족</p>` : ''}` : '')
    + (t.unsure.length ? `<div class="todo">공고의 '${esc(t.unsure.join(', '))}'은 오전·오후를 알 수 없습니다. 공고 칸에 오전이나 오후를 적으십시오.</div>` : '') + (t.none ? '<p class="ex">공고에서 요일과 시간을 찾지 못했습니다.</p>' : '');
}
// 사기 전에 자기 업종이 있는지 볼 수 있게 목록을 먼저 보여 준다
const JOBLIST = () => { const l = Object.keys(JOBS).filter(j => j !== '다른 일');
  return `<div class="box"><p><b>업종 ${l.length}가지</b> · 여기 없으면 일하는 곳을 직접 적습니다</p><p>${l.map(j => KINDS[j] ? `${j}(${Object.keys(KINDS[j]).join(', ')})` : j).join(' · ')}</p></div>`; };
const HOME = () => `<h1>무엇을 쓸지 몰라도 됩니다</h1><div class="start">
  <button class="main" data-act="mode" data-v="write"><b>처음부터 작성</b><span>질문에 답하면 문장이 나옵니다</span></button>
  <button data-act="mode" data-v="check"><b>이력서 검토</b><span>써 둔 이력서를 지원할 곳에 맞게 고쳐 완성합니다</span></button></div>${JOBLIST()}`;
const PAY = () => `<h1>${paid ? `${MAX}번을 모두 뽑았습니다` : '결제하고 열쇠를 받아 사용'}</h1>${paid ? '<p>다시 결제하고 새 열쇠를 등록하면 이어서 뽑을 수 있습니다. 작성한 내용은 그대로 있습니다.</p>' : ''}<div class="box"><ul class="give"><li>답을 고르면 지원동기와 자기소개 문장 완성</li><li>업종 ${Object.keys(JOBS).length - 1}가지 예문 (아래 목록)</li><li>채용공고에 맞춘 문장</li><li>써 둔 이력서를 업종에 맞게 고친 완성본</li><li>공고 시간 비교</li><li>이력서 ${MAX}번 뽑기 (인쇄, PDF, 워드)</li></ul>
  <p><b>3,900원</b></p>
  ${PAY_URL ? `<a class="go" href="${esc(PAY_URL)}" target="_blank" rel="noopener">결제하기</a>` : '<p class="ex">결제 링크 준비 중</p>'}</div>
  ${JOBLIST()}
  <label>열쇠<textarea id="key" placeholder="결제 후 받은 열쇠 붙여넣기" autocomplete="off" spellcheck="false"></textarea></label>
  <div class="foot"><button class="back" data-act="home">이전</button><button class="go push" data-act="key">열쇠 등록</button></div>`;
const CHECK = () => `<h1>써 둔 이력서를 고칩니다</h1>
    <label>써 둔 이력서<textarea class="long" data-t="text" placeholder="이력서 글을 붙여넣기">${esc(S.chk.text)}</textarea></label>
    <p><label class="file">워드 파일 열기<input type="file" id="file" accept=".docx,.txt"></label></p><p class="ex">PDF는 글자를 복사해 붙여넣으십시오.</p>${picker(S.chk)}`;

function todo() {
  const t = [];
  if (!S.name.trim()) t.push('이름이 비어 있습니다.');
  if (!S.tel.trim()) t.push('연락처가 비어 있습니다.');
  if (!S.birth) t.push('생년월일이 비어 있습니다.');
  if (!S.addr.trim()) t.push('주소가 비어 있습니다.');
  if (!S.photo) t.push('사진이 없습니다. 인쇄한 뒤 붙여도 됩니다.');
  if (!S.edu.some(e => e.school.trim())) t.push('학력이 비어 있습니다.');
  if (!S.days.length && !S.timeNote.trim()) t.push('일할 수 있는 요일이 비어 있습니다.');
  if (!!S.from !== !!S.to || S.from && S.from === S.to) t.push('시작 시간과 끝 시간을 확인하십시오.');
  if (!S.start) t.push('시작 가능일이 비어 있습니다.');
  if (S.had && S.career.some(c => !c.place.trim() || !c.from || !does(c).length)) t.push('일한 곳의 이름, 기간, 한 일을 확인하십시오.');
  if (S.had && S.career.some(c => c.from && c.to && c.to < c.from)) t.push('일한 기간의 순서가 맞지 않습니다.');
  S.left.forEach(x => t.push(`옮기지 못한 글: ${x}`));
  { const r = readOf(S); if (r.bring.length) t.push(`공고에서 준비하라고 한 것: ${r.bring.join(', ')}`); if (r.want.includes('오래 일하기') && S.out && ![...S.out.m, ...S.out.s].some(x => /오래|꾸준히/.test(x.t))) t.push('공고에서 오래 일할 사람을 찾습니다. 가능하면 일할 기간을 적으십시오.'); }
  if (S.missDuty.length) t.push(`공고에 있는 일: ${S.missDuty.join(', ')}. 해 봤다면 경험에 추가하십시오.`);
  if (S.out && !S.out.m.length) t.push('지원동기가 없습니다.');
  if (S.out) [...S.out.m, ...S.out.s].filter(x => x.ex).forEach(x => t.push(`내 경험과 맞는지 확인: ${x.t}`));
  return t;
}

const ym = v => v.replace(/-/g, '.');
const span = r => r.from || r.to ? `${ym(r.from)}~${ym(r.to)}` : '';
function age(v) { const n = new Date(), [y, m, d] = v.split('-').map(Number); return n.getFullYear() - y - (n.getMonth() + 1 < m || n.getMonth() + 1 === m && n.getDate() < d ? 1 : 0); }
// 흔히 쓰는 알바 지원서 양식(사진, 학력·경력 표, 지원동기, 근무 조건, 날짜와 서명)을 따른다. 빈칸은 양식처럼 비워 둔다.
function resume(S) {
  const h = (t, o) => ({ t, head: 1, ...o }), v = (t, o) => ({ t: t || '', ...o }), fill = (a, n) => [...a, ...Array(Math.max(0, n - a.length)).fill(null)];
  const block = (name, heads, rows) => [[h(name, { rs: rows.length + 1 }), h(heads[0]), h(heads[1]), h(heads[2], { cs: 2 })], ...rows.map(r => [v(r && r[0]), v(r && r[1], { mid: 1 }), v(r && r[2], { cs: 2 })])];
  const info = [['성명', S.name.trim()], ['생년월일', S.birth && `${ym(S.birth)} (만 ${age(S.birth)}세)`], ['연락처', S.tel.trim()], ['이메일', S.email.trim()], ['주소', S.addr.trim()]].map(([a, b]) => [h(a), v(b, { cs: 3 })]);
  info[0].push({ t: '사진', photo: 1, rs: 5 });
  const edu = S.edu.filter(e => e.school.trim()).map(e => [e.school.trim(), span(e), [e.major.trim(), e.state].filter(Boolean).join(' / ')]);
  const car = S.had ? S.career.filter(c => c.place.trim()).map(c => [c.place.trim(), span(c), does(c).join(', ')]) : S.had === false ? [['경력 없음', '', '']] : [];
  const cert = S.cert.filter(c => c.name.trim()).map(c => [c.name.trim(), c.org.trim()]);
  const say = k => S.out ? S.out[k].map(x => x.t).join(' ') : '';
  const long = (name, k, height) => Object.assign([h(name), v(say(k), { cs: 4, long: 1, key: k })], { h: height });
  const time = S.from && S.from === S.to ? timeText({ ...S, from: '', to: '' }) : timeText(S);
  const d = new Date();
  return { photo: S.photo,
    tables: [[...info, ...block('학력사항', ['학교명', '기간', '전공 / 상태'], fill(edu, 2)), ...block('경력사항', ['근무처', '기간', '주요 업무'], fill(car, 5)).map(r => Object.assign(r, { h: 500 })), [h('자격증', { rs: 3 }), h('자격증명', { cs: 2 }), h('발급 기관', { cs: 2 })], ...fill(cert, 2).map(r => [v(r && r[0], { cs: 2 }), v(r && r[1], { cs: 2 })]), long('지원동기', 'm', 1700), long('자기소개', 's', 2300)],
      [['근무 가능', time], ['시작 가능일', ym(S.start)], ['희망 시급', S.wage.trim()]].map(([a, b]) => [h(a), v(b, { cs: 4 })])],
    foot: ['상기 내용은 사실과 같습니다.', `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일    지원자  ${S.name.trim() || '            '}  (인)`] };
}

function paper() {
  const sample = !S.mode || S.mode === 'pay', el = $('paper');
  document.body.classList.toggle('sample', sample);
  $('left').textContent = paid ? `남은 횟수 ${MAX - count()}번` : '';
  document.body.classList.remove('out');
  if (S.mode === 'check') el.innerHTML = `<p class="ghost">완성본이 여기에 나옵니다.</p>`;
  else {
    const d = resume(sample ? SAMPLE : S), cols = GRID.map(w => `<col style="width:${w / 98.6}%">`).join('');
    const td = c => `<t${c.head ? 'h' : 'd'} colspan="${c.cs || 1}" rowspan="${c.rs || 1}" class="${c.long ? 'long' : c.mid ? 'mid' : ''}${c.photo ? 'photo' : ''}"${c.key && !sample && S.out ? ` contenteditable="plaintext-only" data-doc="${c.key}" title="눌러서 바로 고칠 수 있습니다"` : ''}>${c.photo && !sample ? `<label class="put">${d.photo ? `<img src="${d.photo}" alt="증명사진">` : '사진<span class="noprint">눌러서 넣기</span>'}<input type="file" data-photo accept="image/*" aria-label="사진 넣기"></label>` : esc(c.t)}${sample && c.long ? HIDDEN : ''}</t${c.head ? 'h' : 'd'}>`;
    el.innerHTML = `${sample ? '<p class="ex">가상 예시</p>' : ''}<h1>이력서</h1>${d.tables.map(r => `<table><colgroup>${cols}</colgroup>${r.map(x => `<tr style="height:${(x.h || 420) / 15}px">${x.map(td).join('')}</tr>`).join('')}</table>`).join('')}
      ${sample ? '<p class="lock">나머지 문장은 결제 후 내 답에 맞춰 나옵니다</p>' : `<div class="sign">${d.foot.map(f => `<p>${esc(f)}</p>`).join('')}</div>`}`;
  }
  fit();
}
const fit = () => { const w = $('paper').parentNode.clientWidth; if (w) $('paper').style.zoom = Math.min(1, w / 700); }; // 어느 화면에서나 A4 모양 그대로 줄여 보여 준다
addEventListener('resize', fit);
const SAMPLE = { ...blank(), job: '편의점', duty: ['계산', '물품 진열'], name: '김가상', tel: '010-0000-0000', birth: '2007-05-10', email: 'test@example.com', addr: '가상시 가상동', edu: [{ school: '가상고등학교', from: '2023-03', to: '2026-02', major: '', state: '졸업' }], days: ['토', '일'], from: '07:00', to: '13:00', start: '2027-01-09', had: false, acts: { '학교 행사': ['물건 정리'] }, reasons: ['집이 가까움'], promises: ['시간 지키기'] };
// 결제 전에 베껴 쓰지 못하게 지원동기 한 문장과 자기소개 두 문장만 보여 주고, 나머지는 화면에 글을 아예 넣지 않는다
{ const o = makeSentences(SAMPLE); SAMPLE.out = { m: o.m.slice(0, 1), s: o.s.slice(3, 5) }; }
const HIDDEN = '<div class="bars" aria-hidden="true"><i></i><i></i><i></i></div>';
function draw(top) {
  const last = S.step === 5;
  if (S.mode !== 'write') {
    $('ask').innerHTML = !S.mode ? HOME() : S.mode === 'pay' ? PAY() : `${CHECK()}<div class="foot"><button class="back" data-act="home">이전</button><button class="go push" data-act="check">완성본 만들기</button></div>`;
    paper(); save(); if (top) scrollTo(0, 0); return;
  }
  $('ask').innerHTML = `<nav aria-label="단계">${STEPS.map((t, i) => `<button data-act="step" data-i="${i}" class="${i === S.step ? 'on' : i < S.step ? 'done' : ''}" ${i === S.step ? 'aria-current="step"' : ''} ${i && !S.job || i === 5 && !S.out ? 'disabled' : ''}>${t}</button>`).join('')}</nav>${PAGE[S.step]()}
   <div class="foot">${S.step ? '<button class="back" data-act="prev">이전</button>' : ''}<button class="back see" data-act="see">미리보기</button>
   ${last ? '<button class="go push" data-act="word">워드 저장</button><button class="go" data-act="pdf">PDF·인쇄</button>' : S.step === 4 ? '<button class="go push" data-act="make">이력서 만들기</button>' : `<button class="go push" data-act="next" ${S.job ? '' : 'disabled'}>다음</button>`}</div>`;
  paper(); save();
  if (top) scrollTo(0, 0);
}
const say = t => { $('msg').textContent = t; $('msg').classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => $('msg').classList.remove('on'), 1800); };
const keep = () => { S.hist.push(JSON.stringify(S.out)); if (S.hist.length > 50) S.hist.shift(); };
const flip = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];

const ACT = {
  home() { S.mode = ''; edit = null; document.body.classList.remove('paperview'); draw(1); },
  mode({ v }) { S.mode = paid ? v : 'pay'; draw(1); },
  async key() {
    const v = $('key').value.trim(); let ok = false;
    try { ok = await keyOk(v); } catch { return say('이 브라우저에서는 열쇠를 확인할 수 없습니다. 크롬으로 여십시오.'); }
    if (!ok) return say('열쇠가 맞지 않습니다. 받은 글자를 모두 붙여넣으십시오.');
    localStorage.setItem(K + '-key', v); paid = true; if (SERVER) ask(); S.mode = ''; draw(1); say('열쇠를 등록했습니다.');
  },
  check() {
    const c = S.chk;
    if (!c.job) return say('지원할 곳을 고르십시오.');
    if (!c.text.trim()) return say('이력서 내용을 넣으십시오.');
    if ((S.out || S.name) && !confirm('작성 중인 이력서가 있습니다. 새 완성본으로 바꿉니까?')) return;
    const r = complete(c.text, c), b = blank();
    S = { ...b, ...r, edu: r.edu.length ? r.edu : b.edu, cert: r.cert.length ? r.cert : b.cert, career: r.career.length ? r.career : b.career, job: c.job, kind: c.kind, shop: c.shop, read: c.read, duty: [...c.duty], post: c.post, photo: S.photo, chk: c, mode: 'write', step: 5 };
    edit = null; draw(1);
  },
  chip({ g, v }) {
    const [a, b] = g.split(/\.(.*)/);
    const t = T();
    if (g === 'job') { if (t.job !== v) { t.job = v; t.kind = ''; t.duty = [...readOf(t).duty]; } }
    else if (g === 'kind') { t.kind = t.kind === v ? '' : v; t.duty = t.duty.filter(d => duties(t).includes(d)); }
    else if (g === 'duty') t.duty = flip(t.duty, v);
    else if (g === 'had') S.had = v === '1';
    else if (g === 'exWho') { S.exWho = v; }
    else if (a === 'state') S.edu[b].state = S.edu[b].state === v ? '' : v;
    else if (a === 'work') S.career[b].work = flip(S.career[b].work, v);
    else if (a === 'role') S.acts[b] = flip(S.acts[b], v);
    else if (g === 'acts') { if (S.acts[v]) delete S.acts[v]; else S.acts[v] = []; }
    else S[g] = flip(S[g], v);
    draw();
  },
  radd({ g }) { S[g].push(blank()[g][0]); draw(); },
  rdel({ g, i }) { S[g].splice(i, 1); draw(); },
  nophoto() { S.photo = ''; draw(); },
  cadd() { S.career.push({ place: '', from: '', to: '', work: [] }); draw(); },
  cdel({ i }) { S.career.splice(i, 1); draw(); },
  step({ i }) { S.step = +i; edit = null; draw(1); },
  next() { S.step++; draw(1); },
  prev() { S.step--; edit = null; draw(1); },
  see() { document.body.classList.toggle('paperview'); scrollTo(0, 0); },
  make() {
    const out = makeSentences(S);
    if (S.out) keep();
    S.out = out; S.step = 5; edit = null;
    draw(1);
  },
  edit({ w }) { edit = w.replace('.', ''); draw(); $('ed').focus(); },
  ecancel() { edit = null; draw(); },
  esave({ w }) { const [k, i] = w.split('.'), v = $('ed').value.trim(); if (v !== S.out[k][i].t) { keep(); if (v) S.out[k][i] = { ...S.out[k][i], t: v }; else S.out[k].splice(i, 1); } edit = null; draw(); },
  alt({ w }) { const [k, i] = w.split('.'), x = S.out[k][i]; keep(); x.i = (x.i + 1) % x.alt.length; x.t = x.alt[x.i]; draw(); },
  del({ w }) { const [k, i] = w.split('.'); keep(); S.out[k].splice(i, 1); edit = null; draw(); },
  ex({ g, v }) { if (S.out[g].some(x => x.t === v)) return say('이미 있는 문장입니다.'); keep(); S.out[g].push({ t: v, alt: [v], i: 0, ex: 1 }); draw(); say('추가했습니다.'); },
  opt({ g, i }) { const l = opts(g)[i]; keep(); S.out[g] = l.map(v => ({ t: v, alt: [v], i: 0 })); edit = null; draw(); say(`${+i + 1}번으로 바꿨습니다.`); },
  memo() { const l = fromMemo($('memo').value); if (!l.length) return say('나를 나타내는 말을 적으십시오.'); keep(); S.out.s.push(...l.filter(x => !S.out.s.some(y => y.t === x.t))); draw(); say('자기소개에 넣었습니다.'); },
  undo() { S.out = JSON.parse(S.hist.pop()); edit = null; draw(); },
  async word() {
    if (!await spend()) return;
    const doc = resume(S), name = S.name.trim();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(makeDocx(doc), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
    a.download = `이력서_${name.replace(/[\\/:*?"<>|]/g, '') || '이름없음'}.docx`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000); say('워드 파일을 저장했습니다.');
  },
  async pdf() { if (!await spend()) return; document.body.classList.add('out'); const t = document.title; document.title = `이력서_${S.name.trim() || '이름없음'}`; print(); document.title = t; },
  wipe() { if (!confirm('입력한 내용을 모두 지웁니까? 등록한 열쇠는 그대로입니다.')) return; S = blank(); edit = null; sessionStorage.removeItem(K + '3'); document.body.classList.remove('paperview'); draw(1); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const open = [...document.querySelectorAll('details')].map(d => d.open); ACT[b.dataset.act](b.dataset); if (open.length) document.querySelectorAll('details').forEach((d, i) => d.open = !!open[i]); });
document.addEventListener('input', e => {
  const doc = e.target.dataset.doc; // 이력서에서 바로 고친 지원동기·자기소개
  if (doc) { const t = e.target.innerText.trim(); S.out[doc] = t ? [{ t, alt: [t], i: 0 }] : []; save(); return; }
  const { k, c, t, e: ed, r, p, b } = e.target.dataset;
  if (b) { // 셋을 다 골랐고 실제 있는 날짜일 때만 생년월일로 쓴다
    const a = (S.birth || S.bp || '--').split('-'); a[b] = e.target.value; S.bp = a.join('-');
    S.birth = a.every(Boolean) && new Date(a[0], a[1] - 1, a[2]).getDate() === +a[2] ? S.bp : '';
  } else
  if (p) {
    const to = T(); to[p] = e.target.value;
    if (p === 'post' && takePost(to) || p === 'post' && !to.post.trim()) $('pick').innerHTML = pick(to);
    const n = document.querySelector('[data-act=next]'); if (n) n.disabled = !S.job;
  } else
  if (t) S.chk[t] = e.target.value; else if (ed || r) { const [i, f] = (ed || r).split('.'); S[ed ? 'edu' : 'cert'][i][f] = e.target.value; } else if (k) S[k] = e.target.value; else if (c) { const [i, f] = c.split('.'); S.career[i][f] = e.target.value; } else return;
  paper(); save();
});
// 이력서를 고치기 시작할 때 되돌리기 자리를 남긴다
document.addEventListener('focusin', e => { if (e.target.dataset.doc) keep(); });
document.addEventListener('change', async e => {
  const pf = 'photo' in e.target.dataset && e.target.files[0];
  if (pf) {
    try { // 3:4 증명사진 크기로 가운데를 자른다
      const b = await createImageBitmap(pf), c = document.createElement('canvas'), w = Math.min(b.width, b.height * 3 / 4), h = w * 4 / 3;
      c.width = 354; c.height = 472; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 354, 472); x.drawImage(b, (b.width - w) / 2, (b.height - h) / 2, w, h, 0, 0, 354, 472);
      S.photo = c.toDataURL('image/jpeg', .9); draw();
    } catch { say('사진을 읽지 못했습니다. JPG나 PNG로 넣으십시오.'); }
    return;
  }
  const f = e.target.id === 'file' && e.target.files[0]; if (!f) return;
  try {
    if (/\.pdf$/i.test(f.name)) throw Error('PDF는 글자를 복사해 붙여넣으십시오.');
    if (f.size > 1e7) throw Error('파일이 너무 큽니다.');
    const t = /\.txt$/i.test(f.name) ? await f.text() : await readDocx(await f.arrayBuffer());
    if (!t.trim()) throw Error('파일에 글자가 없습니다. 내용을 직접 붙여넣으십시오.');
    if (S.chk.text.trim() && !confirm('지금 적은 내용을 파일 내용으로 바꿉니까?')) return;
    S.chk.text = t; draw(); say('파일을 읽었습니다. 빠진 글이 없는지 확인하십시오.');
  } catch (x) { say(/[가-힣]/.test(x.message) ? x.message : '파일을 읽지 못했습니다. 내용을 직접 붙여넣으십시오.'); }
});
(async () => {
  try { paid = await keyOk(localStorage.getItem(K + '-key') || ''); } catch { }
  if (!paid) S.mode = ''; else if (SERVER) ask();
  draw();
})();
