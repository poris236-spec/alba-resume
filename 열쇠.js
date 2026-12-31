// 결제한 사람이 받은 열쇠를 확인한다. 여기 있는 값은 확인용이라 이것으로 열쇠를 만들 수는 없다.
// shortcut: 화면 안에서만 막는 방식이라 열쇠를 나눠 쓰거나 코드를 고치면 막지 못함. 피해가 보이면 서버 확인으로 바꾼다.
const PAY_URL = 'https://www.groble.im/products/58MbtU'; // 그로블 결제 화면
const SERVER_URL = 'https://script.google.com/macros/s/AKfycbwAtjdrk4hYoXykfe76l7BHX0zMIc2a3ojUF1KTCTa0kLzUvdKDJwYxxnCVqkWAh7Px/exec'; // 횟수 서버(서버/Code.gs) 웹 앱 주소. 비어 있으면 브라우저에만 센다
const KEY_PUBLIC = { kty: 'EC', crv: 'P-256', x: 'ECL6JXNxgpjlBixNgtxollphNgp88c8Bgv-cWvXTEeA', y: 'CIuFsp9AWTGZ3PGgDAbPyAXeMw24gYVQ_kCMVqhhCPA' };
async function keyOk(text) {
  const m = text.replace(/\s/g, '').match(/^([\w-]{1,40})\.([\w-]{86})$/);
  if (!m) return false;
  const alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }, sig = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/') + '=='), c => c.charCodeAt(0));
  return crypto.subtle.verify(alg, await crypto.subtle.importKey('jwk', KEY_PUBLIC, alg, false, ['verify']), sig, new TextEncoder().encode('alba1:' + m[1]));
}
// 서버에 보낼 열쇠 표시. 서명 앞부분까지 섞어, 주문번호만 아는 사람은 남의 횟수를 건드릴 수 없다
async function keyId(text) {
  const [order, sig] = text.replace(/\s/g, '').split('.');
  const bytes = atob((sig || '').replace(/-/g, '+').replace(/_/g, '/') + '==').slice(0, 32);
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(order + bytes));
  return [...new Uint8Array(d)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
