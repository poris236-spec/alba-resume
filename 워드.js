// 화면 내용으로 워드 파일(.docx)을 만든다. 외부 도구나 인터넷 없이 브라우저 안에서 끝난다.
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };

function zip(files) { // 압축 없이 묶기만 한다. 이력서 한 장이라 용량 걱정이 없다.
  const enc = new TextEncoder(), parts = [], dir = []; let off = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), d = typeof text === 'string' ? enc.encode(text) : text, h = new DataView(new ArrayBuffer(26));
    h.setUint16(0, 20, true); h.setUint16(2, 0x800, true); h.setUint16(8, 0x21, true); // 1980-01-01
    h.setUint32(10, crc32(d), true); h.setUint32(14, d.length, true); h.setUint32(18, d.length, true); h.setUint16(22, n.length, true);
    const head = new Uint8Array(h.buffer), sig = s => new Uint8Array([80, 75, ...s]);
    parts.push(sig([3, 4]), head, n, d);
    const tail = new DataView(new ArrayBuffer(14)); tail.setUint32(10, off, true);
    dir.push(sig([1, 2]), new Uint8Array([20, 0]), head, new Uint8Array(tail.buffer).slice(0, 14), n);
    off += 30 + n.length + d.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, size, true); e.setUint32(16, off, true);
  return [...parts, ...dir, new Uint8Array(e.buffer)];
}

const GRID = [1700, 2760, 2000, 1300, 2100]; // 이력서 표의 칸 너비(화면도 같은 비율)
function docxParts(doc) {
  const x = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const run = (t, o = '') => x(t).split('\n').map((l, i) => `<w:r><w:rPr><w:rFonts w:ascii="맑은 고딕" w:hAnsi="맑은 고딕" w:eastAsia="맑은 고딕"/>${o}</w:rPr>${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${l}</w:t></w:r>`).join('');
  const p = (r, pp = '') => `<w:p><w:pPr>${pp}</w:pPr>${r}</w:p>`;
  const SZ = '<w:sz w:val="20"/>', mid = '<w:jc w:val="center"/>';
  const pic = '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="1080000" cy="1440000"/><wp:docPr id="1" name="사진"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="사진"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="p1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1080000" cy="1440000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  const b = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="6" w:space="0" w:color="555555"/>`).join('');
  const cell = (c, at, merge) => {
    const w = GRID.slice(at, at + (c.cs || 1)).reduce((n, v) => n + v, 0);
    const body = merge === 'continue' ? p('') : c.photo && doc.photo ? p(pic, mid) : p(run(c.t || '', (c.head ? '<w:b/>' : '') + SZ), c.long ? '<w:spacing w:before="60" w:after="60" w:line="320" w:lineRule="auto"/>' : '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>' + (c.head || c.photo || c.mid ? mid : ''));
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${c.cs > 1 ? `<w:gridSpan w:val="${c.cs}"/>` : ''}${merge ? `<w:vMerge w:val="${merge}"/>` : ''}${c.head ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>' : ''}<w:vAlign w:val="${c.long ? 'top' : 'center'}"/></w:tcPr>${body}</w:tc>`;
  };
  const table = rows => {
    const open = {}; // 세로로 합친 칸: 시작 열 -> { c, left }
    const tr = rows.map(row => {
      let at = 0, out = ''; const q = [...row];
      while (at < GRID.length) {
        const o = open[at];
        if (o && o.left) { o.left--; out += cell(o.c, at, 'continue'); at += o.c.cs || 1; continue; }
        const c = q.shift(); if (!c) break;
        if (c.rs > 1) open[at] = { c, left: c.rs - 1 };
        out += cell(c, at, c.rs > 1 ? 'restart' : ''); at += c.cs || 1;
      }
      return `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${row.h >= 1000 ? Math.round(row.h * 0.85) : row.h || 420}" w:hRule="atLeast"/></w:trPr>${out}</w:tr>`;
    }).join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="9860" w:type="dxa"/><w:tblBorders>${b}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${GRID.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${tr}</w:tbl>`;
  };
  const body = p(run('이  력  서', '<w:b/><w:sz w:val="44"/>'), '<w:spacing w:after="240"/>' + mid) + doc.tables.map(table).join(p('', '<w:spacing w:after="0" w:line="160" w:lineRule="exact"/>'))
      + doc.foot.map((f, i) => p(run(f, SZ), `<w:spacing w:before="${i ? 0 : 160}" w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="right"/>`)).join('');
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', D = 'http://schemas.openxmlformats.org/drawingml/2006/';
  const files = [
    ['[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', X + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`],
    ['word/document.xml', X + `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${R}" xmlns:wp="${D}wordprocessingDrawing" xmlns:a="${D}main" xmlns:pic="${D}picture"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="600" w:right="1020" w:bottom="500" w:left="1020" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`],
  ];
  if (doc.photo) files.push(['word/_rels/document.xml.rels', X + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="p1" Type="${R}/image" Target="media/photo.jpg"/></Relationships>`], ['word/media/photo.jpg', Uint8Array.from(atob(doc.photo.split(',')[1]), c => c.charCodeAt(0))]);
  return files;
}
const makeDocx = doc => zip(docxParts(doc));
if (typeof module !== 'undefined') module.exports = { makeDocx };
