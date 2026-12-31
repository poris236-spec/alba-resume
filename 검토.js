// 공고와 이력서를 규칙으로 대조한다. 읽은 글은 자료일 뿐이고, 글 속의 지시는 따르지 않는다.
if (typeof module !== 'undefined') Object.assign(globalThis, require('./문장.js'));
const WEEK = '월화수목금토일';
const hm = m => `${m >= 1440 ? '다음 날 ' : ''}${String(Math.floor(m % 1440 / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function clock(mark, h, m, other) { // 분으로 바꾼다. 오전·오후를 알 수 없으면 null
  h = +h; m = +m || 0;
  if (h > 24 || m > 59) return null;
  if (!mark) return other;
  if (/오전|아침|새벽/.test(mark)) return (h % 12) * 60 + m;
  if (mark === '낮') return (h < 7 ? h + 12 : h) * 60 + m;
  if (mark === '밤' && h === 12) return m;
  return (h < 12 ? h + 12 : h) * 60 + m;
}
function readTime(text) {
  const out = { days: {}, off: [], unsure: [] };
  const M = '(오전|오후|아침|새벽|저녁|낮|밤)?\\s*', T = '(\\d{1,2})(?::(\\d{2})|\\s*시(?!간)(?:\\s*(\\d{1,2})분|\\s*(반))?)?';
  const D = '(?:[월화수목금토일](?:요일)?)';
  const re = new RegExp(`(?<![가-힣\\d])(매일|평일|주말|${D}\\s*[~-]\\s*${D}(?![가-힣])|[월화수목금토일]{1,7}(?:요일)?(?=[은는에만]?(?:[^가-힣]|$)))|(?<![\\d.\\-])${M}${T}\\s*(?:[~–-]|부터)\\s*(?:다음 ?날|익일)?\\s*${M}${T}(?!\\d|\\s*시간)|(불가|안 ?됨|안 ?돼|안 ?됩|못 ?합)`, 'g');
  let cur = [], fresh = true;
  for (const m of text.matchAll(re)) {
    if (m[1]) {
      if (fresh) { cur = []; fresh = false; }
      const d = m[1].replace(/요일|\s/g, '');
      if (d === '매일') cur.push(...WEEK); else if (d === '평일') cur.push(...'월화수목금'); else if (d === '주말') cur.push(...'토일');
      else if (/[~-]/.test(d)) { let i = WEEK.indexOf(d[0]); const e = WEEK.indexOf(d[2]); for (let n = 0; n < 7; n++, i = (i + 1) % 7) { cur.push(WEEK[i]); if (i === e) break; } }
      else cur.push(...d);
    } else if (m[12]) { if (!fresh) { out.off.push(...cur); fresh = true; } }
    else {
      if (!/[:시]/.test(m[0]) || !cur.length) continue;
      const [, , k1, h1, c1, n1, b1, k2, h2, c2, n2, b2] = m;
      const m1 = c1 || n1 || (b1 ? 30 : 0), m2 = c2 || n2 || (b2 ? 30 : 0), a = +h1 * 60 + +m1, b = +h2 * 60 + +m2;
      const sure = +h1 > 12 || +h2 > 12 || h1 === '00' || h1 === '0' || c1 && (h1[0] === '0' || +h1 >= 7);
      let s, e;
      if (!k1 && !k2) { if (sure) { s = a; e = b; } }
      else {
        s = clock(k1, h1, m1, +h1 > 12 ? a : null); e = clock(k2, h2, m2, null);
        if (s === null && e !== null) s = a < e ? a : null;           // '9~오후 6시'
        if (e === null && s !== null) { e = b; while (e <= s && e < 1440 && +h2 <= 12) e += 720; } // '오후 2~8시', '오전 9~6시'
      }
      const days = [...new Set(cur)];
      if (s != null && e != null) { if (e <= s) e += 1440; if (e - s <= 960) { days.forEach(d => (out.days[d] = out.days[d] || []).push([s, e])); fresh = true; continue; } }
      out.unsure.push({ days, text: m[0].trim() }); fresh = true;
    }
  }
  return out;
}
function compareTime(post, mine) {
  const p = readTime(post), a = readTime(mine), rows = [];
  for (const d of WEEK) {
    if (!p.days[d]) continue;
    const next = WEEK[(WEEK.indexOf(d) + 1) % 7];
    const need = p.days[d].map(([s, e]) => `${hm(s)}~${hm(e)}`).join(', ');
    if (a.unsure.some(u => u.days.includes(d))) { rows.push({ d, need, state: '확인', note: '이력서 시간의 오전·오후나 순서 확인' }); continue; }
    if (!a.days[d]) { rows.push(a.off.includes(d) ? { d, need, state: '다름', note: '근무 불가로 적힘', miss: p.days[d].reduce((n, [s, e]) => n + e - s, 0) } : { d, need, state: '확인', note: '이력서에 이 요일이 없음' }); continue; }
    const have = [...a.days[d], ...(a.days[next] || []).map(([s, e]) => [s + 1440, e + 1440])].sort((x, y) => x[0] - y[0]);
    const gaps = []; let miss = 0;
    for (let [s, e] of p.days[d]) { for (const [hs, he] of have) { if (he <= s || hs >= e) continue; if (hs > s) { gaps.push([s, hs]); } s = he; } if (s < e) gaps.push([s, e]); }
    gaps.forEach(([s, e]) => miss += e - s);
    rows.push(miss ? { d, need, state: '다름', miss, note: gaps.map(([s, e]) => `${hm(s)}~${hm(e)}`).join(', ') + ' 부족' } : { d, need, state: '맞음', miss: 0, note: '' });
  }
  const unsure = p.unsure.map(u => u.text);
  return { rows, unsure, none: !rows.length && !unsure.length };
}

const DUTY = {
  계산: /계산|캐셔|포스|POS/i, '물품 진열': /진열/, '매장 청소': /청소/, '재고 확인': /재고|검수/, '주문 받기': /주문/, '음료 만들기': /음료|제조|바리스타/, 설거지: /설거지/, '홀 서빙': /(?:홀 ?)?서빙|홀 ?응대/, '테이블 정리': /테이블|식탁/, '주방 보조': /주방/, 포장: /포장/, 배달: /배달/,
  조리: /조리|튀김|그릴/, '손님 응대': /(?:손님|고객) ?응대|접객|판매/, '좌석 정리': /(?:좌석|자리) ?정리/, '표 확인': /검표|표 ?확인|티켓/, '매점 판매': /매점|팝콘/, '상영관 정리': /상영관/, '손님 안내': /(?:손님|고객|관람객|입장|좌석) ?안내|안내 ?(?:요원|데스크|업무)/,
  '물건 분류': /분류|소분|피킹/, 상하차: /상 ?[·,/]? ?하차|상차/, 채점: /채점/, '출결 확인': /출결|출석/, '자료 복사': /복사|제본/, '교실 정리': /(?:교실|강의실) ?정리/, '자료 입력': /(?:자료|데이터|엑셀) ?입력|타이핑/, '문서 정리': /문서|서류 ?정리/, '전화 받기': /전화 ?(?:받|응대|업무)/, '우편 정리': /우편/,
  '행사 준비': /행사 ?(?:준비|진행)|부스|세팅|셋팅/, '물품 나눠 주기': /나눠|배부|전단/, 뒷정리: /뒷정리|철수/, '불판 교체': /불판/, '음식 채우기': /음식 ?(?:채우|보충|리필)/, '옷 정리': /(?:옷|의류) ?정리/,
  '음식 서빙': /음식 ?(?:서빙|나르)|자리 ?서빙/, '간식 판매': /간식|과자/, 조립: /조립/, '제품 검사': /검사|불량/, '놀이기구 안내': /놀이기구|어트랙션/, '물품 판매': /(?:물품|기념품|굿즈) ?판매/, '연회 서빙': /연회/, '객실 정리': /객실|룸메이드|하우스키핑/, '상담 내용 적기': /상담/, '물건 정리': /(?:물건|물품|창고) ?정리/, 청소: /청소/,
};
// 업종: [가게를 가리키는 말, 하는 일을 가리키는 말]
const FIND = {
  편의점: [/편의점|\bCU\b|GS25|세븐일레븐|이마트24/i, /담배|유통기한/], 카페: [/카페|커피|스타벅스|이디야|투썸|빽다방/, /바리스타|음료|제조/], 식당: [/식당|음식점|레스토랑/, /서빙|홀|주방|테이블/],
  패스트푸드: [/패스트푸드|버거|맥도날드|롯데리아|KFC|맘스터치|서브웨이/i, /크루|튀김/], '매장 판매': [/마트(?!24)|판매 ?(?:직|사원|알바|스태프)|옷 ?가게|의류/, /판매|진열|고객 ?응대/], PC방: [/PC ?방|피시방|피씨방/i, /좌석/], 영화관: [/영화관|CGV|롯데시네마|메가박스/i, /매점|팝콘|검표|상영/],
  물류: [/물류|택배 ?(?:분류|상하차)|상하차|쿠팡|허브/, /분류|피킹|소분/], '학원 보조': [/학원|조교/, /채점|출결/], 사무보조: [/사무 ?보조|사무직|사무 ?알바/, /문서|(?:자료|데이터) ?입력|엑셀/], 배달: [/배달 ?(?:기사|원|알바|직원|라이더)|라이더/, /배달/], 공장: [/공장|생산직|제조 ?(?:업|직|공장)/, /조립|불량/], 놀이공원: [/놀이공원|테마파크|워터파크|키즈 ?카페|롯데월드|에버랜드/, /놀이기구/], '호텔·연회장': [/호텔|연회장|리조트/, /연회|객실/], 고객센터: [/고객 ?센터|콜센터|텔레마케|전화 ?상담/, /상담/], '행사 스태프': [/행사|박람회|콘서트|웨딩|예식/, /스태프|스텝|부스/],
};
const FINDKIND = {
  식당: { 고깃집: /고깃집|고기집|삼겹|갈비|불판|정육/, 분식집: /분식|김밥|떡볶이/, 중식당: /중식당|중국집|짜장|반점/, 일식당: /일식|초밥|스시|라멘|돈까스|돈가스/, 치킨집: /치킨|통닭/, 피자집: /피자/, 술집: /술집|포차|호프|주점|이자카야/, 뷔페: /뷔페/, 한식당: /한식|백반|국밥|찌개|냉면/ },
  카페: { 스터디카페: /스터디 ?카페|독서실/, 빵집: /빵집|베이커리|제과|파리바게뜨|뚜레쥬르/, '커피 전문점': /커피|스타벅스|이디야|투썸|빽다방/ },
  '매장 판매': { 마트: /마트(?!24)/, 옷가게: /옷 ?가게|의류/, '화장품 매장': /화장품|올리브영/, 생활용품점: /다이소|생활용품/, 서점: /서점|문고/ },
};
const WANT = [['오래 일하기', /장기|오래|\d+ ?개월 ?이상/], ['시간 지키기', /성실|지각|시간 ?(?:약속|엄수)|책임감/], ['먼저 인사하기', /친절|밝은|인사|서비스 ?마인드/], ['한 번 더 확인하기', /꼼꼼|정확/], ['모르면 묻기', /초보|무경험|경험 ?없|교육/]];
const BRING = ['보건증', '신분증', '통장 사본', '등본', '운전면허'];
const BRAND = 'GS25|CU|세븐일레븐|이마트24|스타벅스|이디야커피|투썸플레이스|메가커피|컴포즈커피|빽다방|파리바게뜨|뚜레쥬르|맥도날드|롯데리아|버거킹|KFC|맘스터치|서브웨이|올리브영|다이소|CGV|롯데시네마|메가박스|쿠팡';
function findShop(p) { // 가게 이름. 확실하지 않으면 빈칸으로 두고 사용자가 적는다
  const branch = '(?: ?(?!편의점|음식점|전문점|채점)[가-힣0-9]{1,8}점(?![가-힣]))?', tail = '식당|분식|카페|커피|치킨|피자|갈비|국밥|김밥|마트|베이커리|PC방|학원|포차|뷔페|반점|스시|편의점|서점|물류센터';
  const m = p.match(/(?:상호|매장|가게|업체|회사|기업|점포)\s*(?:명|이름)?\s*[:：]\s*([^\n/|,(]{2,20})/) || p.match(new RegExp(`(?<![A-Za-z가-힣])((?:${BRAND})${branch})`, 'i')) || p.match(new RegExp(`(?<![가-힣A-Za-z0-9])([가-힣A-Za-z0-9]{1,10}(?:${tail})${branch})(?=[^가-힣A-Za-z0-9]|에서|$)`));
  const v = m ? m[1].trim() : '';
  return /모집|구인|채용|알바|급구|주말|평일|동네|스터디카페|보습학원/.test(v) ? '' : v;
}
function readPost(p) { // 공고에서 업종, 종류, 가게, 하는 일, 원하는 사람, 준비물을 찾는다
  if (/고객 ?센터|콜센터/.test(p)) p = p.replace(/판매/g, '');
  const score = Object.keys(FIND).map(j => [j, (FIND[j][0].test(p) ? 3 : 0) + (FIND[j][1].test(p) ? 1 : 0) + (Object.values(FINDKIND[j] || {}).some(r => r.test(p)) ? 2 : 0)]).sort((a, b) => b[1] - a[1])[0];
  const job = score[1] ? score[0] : '', kind = (Object.entries(FINDKIND[job] || {}).find(([, r]) => r.test(p)) || [''])[0];
  return { job, kind, shop: findShop(p), duty: Object.keys(DUTY).filter(d => d !== '청소' && DUTY[d].test(p)), want: WANT.filter(([, r]) => r.test(p)).map(x => x[0]), bring: BRING.filter(b => p.replace(/\s/g, '').includes(b.replace(' ', ''))) };
}
const NEED = { 이름: /이름|성명|^[가-힣]{2,4}\s*(?:\/|$)/m, 연락처: /01\d[- .]?\d{3,4}[- .]?\d{4}/, '일할 수 있는 시간': null, '시작 가능일': /시작 ?(?:가능|일)|(?:즉시|바로|부터)\s*(?:근무|출근|시작|일할)/, 지원동기: /지원 ?(?:동기|이유|했|하게|합니다)/ };
function checkItems(post, mine) {
  const out = Object.entries(NEED).map(([k, r]) => ({ k, state: (r ? r.test(mine) : Object.keys(readTime(mine).days).length) ? '있음' : '없음' }));
  if (post.trim()) for (const [k, r] of Object.entries(DUTY)) if (k !== '청소' && r.test(post)) out.push({ k, state: r.test(mine) ? '맞음' : '확인', duty: 1 });
  return out;
}

const SPELL = [[/됬/g, '됐'], [/되요/g, '돼요'], [/할께요/g, '할게요'], [/않되/g, '안 되'], [/몇일/g, '며칠'], [/금새/g, '금세'], [/설겆이/g, '설거지'], [/오랫만/g, '오랜만'], [/역활/g, '역할'], [/왠만/g, '웬만'], [/읍니다/g, '습니다'], [/겟습니다/g, '겠습니다'], [/했엇/g, '했었'], [/알바몬에서 보고/g, '알바몬을 보고']];
const TONE = [[/하겠어요|할게요/g, '하겠습니다'], [/싶어요/g, '싶습니다'], [/했어요/g, '했습니다'], [/있어요/g, '있습니다'], [/없어요/g, '없습니다'], [/좋아해요/g, '좋아합니다'], [/좋아요/g, '좋습니다'], [/이에요|예요|이예요/g, '입니다'], [/해요/g, '합니다'], [/돼요/g, '됩니다']];
// 문장 하나를 고친다. 이력서에 적힌 사실이나 '하겠습니다' 약속만 쓴다.
function fixSentence(from, ctx) {
  const why = []; let to = from;
  const sub = (list, w) => { const b = to; list.forEach(([r, v]) => to = to.replace(r, v)); if (b !== to) why.push(w); };
  sub(SPELL, '맞춤법');
  sub([[/(?<![.!?])\s*[ㅋㅎㅠㅜ]{2,}(?=\s+\S)/g, '.'], [/\s*[ㅋㅎㅠㅜ]{1,}|\s*\^\^|\s*[~]+(?=\s*$)/g, ''], [/!{2,}/g, '!']], '대화체 기호 빼기');
  sub(TONE, '말투를 합니다체로 맞춤');
  if (/^(?:무엇이든|뭐든|항상|정말)?\s*(?:열심히|성실히|성실하게|최선을 다해)\s*(?:일\s*)?하겠습니다[.!]?$/.test(to)) {
    const s = ctx.next(); if (s) { to = s.t; why.push(s.why); }
  }
  if (why.length && /다$/.test(to)) to += '.';
  return { t: to, why: why.join(', ') };
}
const sentences = text => (text.match(/.+?(?:[.!?~]+(?=\s|$)|$)/gm) || []).map(x => x.trim()).filter(x => x.length > 3);

const LABEL = [['name', '이름|성명'], ['birth', '생년월일|생일'], ['tel', '연락처(?:\\(핸드폰\\))?|전화번호|전화|휴대폰|핸드폰'], ['email', '이메일|메일|e-?mail'], ['addr', '현 ?주소|주소|거주지|사는 ?곳'], ['edu', '학력 ?사항|최종 ?학력|학력'], ['career', '(?:아르바이트|알바)? ?경력 ?사항|(?:아르바이트|알바) ?경력|경력'], ['cert', '자격 ?사항|자격증|자격|면허'],
  ['m', '지원 ?동기|지원 ?이유'], ['s', '자기 ?소개서?|성격(?:의 ?장단점)?|장점'], ['time', '근무 ?가능(?: ?(?:시간|요일))?|근무 ?시간|근무 ?요일|가능 ?시간|희망 ?근무(?: ?(?:시간|요일))?'], ['start', '시작 ?가능일|출근 ?가능일|근무 ?시작일'], ['wage', '희망 ?시급|시급'], ['skip', '지원 ?업무|지원 ?분야|희망 ?휴일|사진|이력서|상기 내용은.*|위 내용은.*']];
const LRE = LABEL.map(([k, r]) => [k, new RegExp(`^[\\s\\[<■●▶*·-]*(?:${r})(?:[\\]>]|\\s*[:：]|(?=\\s)|$)\\s*`, 'i')]);
const PERIOD = /(\d{4})\s*[.\-/년]\s*(\d{1,2})월?\s*[~–-]\s*(?:(\d{4})\s*[.\-/년]\s*(\d{1,2})월?|현재|재직중?)?/;
const two = n => String(n).padStart(2, '0');
function takePeriod(l) { const m = l.match(PERIOD); return m ? { rest: l.replace(m[0], ' ').replace(/\s+/g, ' ').trim(), from: `${m[1]}-${two(m[2])}`, to: m[3] ? `${m[3]}-${two(m[4])}` : '' } : { rest: l.trim(), from: '', to: '' }; }
const DAY = /(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/;

function parseResume(text) { // 이력서 글을 칸별로 나눈다. 어디에 넣을지 모르는 글은 버리지 않고 left에 모은다
  const o = { name: '', birth: '', tel: '', email: '', addr: '', wage: '', start: '', timeNote: '', days: [], from: '', to: '', edu: [], career: [], cert: [], had: null, m: [], s: [], left: [] };
  let sec = '';
  const lines = text.replace(/이\s+력\s+서/g, '이력서').split('\n').flatMap(l => !LRE.some(([, r]) => r.test(l)) && /\s[/|]\s/.test(l) && /\d{3,4}/.test(l) ? l.split(/\s[/|]\s/) : [l]);
  for (let line of lines.map(l => l.trim()).filter(Boolean)) {
    const hit = LRE.find(([, r]) => r.test(line)); let k = sec, v = line;
    if (hit) { k = hit[0]; v = line.replace(hit[1], '').trim(); sec = ['edu', 'career', 'cert', 'm', 's'].includes(k) ? k : ''; if (k === 'skip' || !v) continue; }
    if (!hit && ['edu', 'career', 'cert'].includes(k) && /(?:다|요)[.!~ㅎㅋㅠㅜ^]*$/.test(v) && !PERIOD.test(v)) k = sec = '';
    if (/^(학교명|근무처|직장명|자격증명)\s/.test(v)) continue;
    const tel = v.match(/01\d[- .]?\d{3,4}[- .]?\d{4}/), mail = v.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
    if (tel && !o.tel) o.tel = tel[0]; if (mail && !o.email) o.email = mail[0];
    if ((tel || mail) && (!k || k === 'tel' || k === 'email')) continue;
    if (k === 'birth') { const d = v.match(DAY); if (d) o.birth = `${d[1]}-${two(d[2])}-${two(d[3])}`; else o.left.push(line); }
    else if (k === 'start') { const d = v.match(DAY); if (d) o.start = `${d[1]}-${two(d[2])}-${two(d[3])}`; else o.timeNote = [o.timeNote, `시작 ${v}`].filter(Boolean).join(', '); }
    else if (k === 'name' || k === 'addr' || k === 'wage') o[k] = v;
    else if (k === 'time') {
      const r = readTime(v), seg = Object.entries(r.days), one = seg.length && !r.off.length && !r.unsure.length && seg.every(([, x]) => x.length === 1 && x[0].join() === seg[0][1][0].join());
      if (one) { o.days = seg.map(([d]) => d); [o.from, o.to] = seg[0][1][0].map(m => hm(m % 1440)); } else o.timeNote = [v, o.timeNote].filter(Boolean).join(', ');
    } else if (k === 'edu') {
      const p = takePeriod(v), st = (p.rest.match(/졸업 ?예정|재학|휴학|졸업|중퇴/) || [''])[0].replace('졸업예정', '졸업 예정'), r = p.rest.replace(st, '').replace(/\(\s*\)|중$/g, '').trim(), m = r.match(/^(.*?(?:학교|대학원|대학|고|중))(?=\s|$)\s*(.*)$/);
      o.edu.push({ school: m ? m[1] : r, major: (m ? m[2] : '').replace(/^[/,\s]+|[/,\s]+$/g, ''), from: p.from, to: p.to, state: st });
    } else if (k === 'career') {
      if (/없음|없습니다|무경력/.test(v)) { o.had = false; continue; }
      const p = takePeriod(v), at = Object.values(DUTY).map(r => p.rest.search(r)).filter(i => i > 0), cut = at.length ? Math.min(...at) : p.rest.indexOf(' ') > 0 ? p.rest.indexOf(' ') : p.rest.length;
      o.had = true; o.career.push({ place: p.rest.slice(0, cut).replace(/에서$|[,/\s-]+$/g, '').trim(), from: p.from, to: p.to, work: p.rest.slice(cut).split(/[,·/]/).map(x => x.trim()).filter(Boolean) });
    } else if (k === 'cert') { if (/없음/.test(v)) continue; const d = v.match(/(\d{4})\s*[.\-/년]\s*(\d{1,2})월?/); o.cert.push({ name: (d ? v.replace(d[0], '') : v).trim(), date: d ? `${d[1]}-${two(d[2])}` : '', org: '' }); }
    else if (k === 'm' || k === 's') o[k].push(...sentences(v));
    else if (!o.name && /^[가-힣]{2,4}$/.test(v)) o.name = v;
    else if (/[다요죠][.!~ㅎㅋㅠㅜ^]*$/.test(v) || v.length > 25) sentences(v).forEach(x => o[/지원|싶어/.test(x) ? 'm' : 's'].push(x));
    else o.left.push(line);
  }
  return o;
}

// 쓴 이력서 + 지원할 곳(to: job, kind, shop, duty, post) -> 완성본. from은 원래 문장, why는 바꾼 이유
function complete(text, to) {
  const o = parseResume(text), { job, post } = to, at = place(to), shop = to.shop.trim(), car = o.career.filter(c => c.place && c.work.length), kind = (KINDS[job] || {})[to.kind], read = readPost(post);
  const linked = car.length ? [{ t: `${car[0].place}에서 ${eul(car[0].work.join(', '))} 한 경험을 살려 ${at}에서 일하고 싶어 지원했습니다.`, why: '이력서에 적은 경력과 연결' }] : [];
  const promise = [...(kind ? kind.say.map(t => ({ t, why: `${to.kind} 일에 맞는 약속으로 바꿈` })) : []), ...EXAMPLES[job]['첫'].자기소개.map(t => ({ t, why: `${job} 일에 맞는 약속으로 바꿈` }))], seen = new Set();
  const run = (list, next) => list.flatMap(from => {
    const key = from.replace(/[\s.!?~]/g, ''); if (key.length > 6 && seen.has(key)) return []; seen.add(key);
    const f = fixSentence(from, { next }); return [{ t: f.t, alt: f.why ? [f.t, from] : [f.t], i: 0, from, why: f.why }];
  });
  const m = run(o.m, () => linked.shift() || promise.shift()), s = run(o.s, () => promise.shift());
  const item = (t, why) => ({ t, alt: [t], i: 0, from: '', why });
  const none = { ...o, ...to, had: null, career: [], acts: {}, actFree: '', reasons: [], reasonFree: '', promises: [] };
  if (!m.length && linked.length) m.push(item(linked[0].t, linked[0].why));
  const first = makeSentences(none).m[0];
  if (first && !(shop && o.m.some(x => x.includes(shop)))) m.unshift(item(first.t, '공고의 가게와 하는 일에 맞춤'));
  if (!m.length) m.push({ ...item(`${at}에서 하는 일을 하나씩 배우고 싶어 지원했습니다.`, '지원동기가 없어 새로 넣음'), ex: 1 });
  if (s.length < 2 && car.length && !s.some(x => x.t.includes(car[0].place))) s.push(item(makeSentences({ ...none, had: true, duty: [], career: car.slice(0, 1) }).s[0].t, '적은 경력을 문장으로 넣음'));
  // '오래 일하기'는 사실이라 대신 정하지 않고 확인할 것으로 알린다
  read.want.filter(w => w !== '오래 일하기').slice(0, 2).forEach(w => { if (s.length < 5 && !s.some(x => PROMISES[w].includes(x.t))) s.push(item(PROMISES[w][0], '공고에서 원하는 사람에 맞춤')); });
  while (s.length < 3 && promise.length) s.push(item(promise.shift().t, `${to.kind || job} 일에 맞는 약속을 새로 넣음`));
  return { ...o, out: { m, s }, missDuty: checkItems(post, text).filter(x => x.duty && x.state === '확인').map(x => x.k) };
}

async function readDocx(buf) { // 워드 파일에서 글자만 꺼낸다
  const v = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('워드 파일이 아니거나 암호가 걸려 있습니다.');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i--;) {
    const size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), off = v.getUint32(p + 42, true);
    if (name === 'word/document.xml') {
      const s = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), data = u.subarray(s, s + size);
      const xml = v.getUint16(p + 10, true) ? await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(data);
      const doc = new DOMParser().parseFromString(xml, 'application/xml'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
      const para = n => [...n.getElementsByTagNameNS(W, '*')].map(x => x.localName === 't' ? x.textContent : x.localName === 'br' ? '\n' : x.localName === 'tab' && x.parentNode.localName === 'r' ? ' ' : '').join('');
      const walk = n => [...n.children].flatMap(x => x.localName === 'p' ? [para(x)] : x.localName === 'tbl' ? [...x.getElementsByTagNameNS(W, 'tr')].map(r => { const c = [...r.children].filter(y => y.localName === 'tc').map(y => walk(y).join(' ').trim()), v = c.filter(y => y && y !== '사진'); return c[0] && v.length === 2 ? v.join(': ') : v.join(' '); }) : x.localName === 'sdt' || x.localName === 'sdtContent' ? walk(x) : []);
      return walk(doc.getElementsByTagNameNS(W, 'body')[0]).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  throw Error('워드 파일에서 글을 찾지 못했습니다.');
}
if (typeof module !== 'undefined') module.exports = { readTime, compareTime, checkItems, parseResume, complete, readPost, DUTY };
