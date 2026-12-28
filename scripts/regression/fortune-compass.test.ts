/**
 * La bàn vận mệnh (lib/compass/data.ts): bố cục 24 sơn / 8 quái, sơn dưới kim theo góc quay,
 * can ngày tính nhẩm khớp lunar-javascript, và quan hệ ngũ hành.
 */
import assert from 'node:assert/strict';
import { Solar } from 'lunar-javascript';
import { viAlmanac } from '../../lib/almanac/terms-vi';
import { COMMON_ACTIVITIES } from '../../lib/almanac/day-detail';
import {
  MOUNTAINS, STEMS, TRIGRAMS, TRIGRAM_ADVICE, buildDayNote, dayStemIndex, dayVerdict, mountainAt, normalizeAngle, relation,
} from '../../lib/compass/data';

// 24 sơn, cách nhau 15°, mỗi quái quản đúng 3 sơn liền nhau
assert.equal(MOUNTAINS.length, 24);
assert.equal(new Set(MOUNTAINS.map(m => m.han)).size, 24);
MOUNTAINS.forEach((m, i) => assert.equal(m.angle, i * 15));
for (let t = 0; t < 8; t++) assert.equal(MOUNTAINS.filter(m => m.trigram === t).length, 3, TRIGRAMS[t].han);
// Sơn mang tên quái nằm giữa cung của chính quái đó (艮 坤 乾 巽)
for (const [han, gua] of [['艮', '艮'], ['巽', '巽'], ['坤', '坤'], ['乾', '乾']]) {
  const m = MOUNTAINS.find(x => x.han === han)!;
  assert.equal(TRIGRAMS[m.trigram].han, gua);
}
// Phương vị Hậu Thiên: Bắc 坎, Đông 震, Nam 离, Tây 兑
const at = (deg: number) => TRIGRAMS[MOUNTAINS.find(m => m.angle === deg)!.trigram].han;
assert.deepEqual([at(0), at(90), at(180), at(270)], ['坎', '震', '离', '兑']);
assert.deepEqual([at(345), at(15)], ['坎', '坎']); // Nhâm và Quý vẫn thuộc Khảm
// Số Lạc Thư: mỗi số 1–9 trừ 5 xuất hiện đúng một lần
assert.deepEqual(TRIGRAMS.map(t => t.number).sort(), [1, 2, 3, 4, 6, 7, 8, 9]);
// Hào: ☰ ba dương, ☷ ba âm, ☳ chỉ hào dưới dương
assert.deepEqual(TRIGRAMS.find(t => t.han === '震')!.lines, [true, false, false]);
for (const t of TRIGRAMS) assert.equal([...t.symbol].length, 1, t.han);
for (const m of MOUNTAINS) assert.ok(m.message.vi.length > 20 && m.message.zh.length > 8, m.han);

// Kim cố định ở đỉnh: quay đĩa +90° (theo chiều kim đồng hồ) thì điểm 270° (Dậu) lên đỉnh
assert.equal(mountainAt(0).han, '子');
assert.equal(mountainAt(90).han, '酉');
assert.equal(mountainAt(-90).han, '卯');
assert.equal(mountainAt(180).han, '午');
assert.equal(mountainAt(7).han, '子');
assert.equal(mountainAt(8).han, '壬');
assert.equal(mountainAt(-8).han, '癸');
assert.equal(mountainAt(360 * 5 + 15).han, '壬');
assert.equal(normalizeAngle(-30), 330);

// Can ngày tính nhẩm phải khớp thư viện lịch âm (quét 3 năm, đủ mọi vòng 10 can)
for (let t = Date.UTC(2024, 0, 1); t <= Date.UTC(2026, 11, 31); t += 86_400_000) {
  const d = new Date(t);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
  const gan = Solar.fromYmd(y, m, day).getLunar().getDayGan();
  assert.equal(STEMS[dayStemIndex(y, m, day)], gan, `${y}-${m}-${day}`);
}
assert.equal(STEMS[dayStemIndex(1950, 1, 1)], Solar.fromYmd(1950, 1, 1).getLunar().getDayGan());

// Ngũ hành
assert.equal(relation('水', '水'), 'same');
assert.equal(relation('木', '水'), 'dayFeeds');    // ngày Thuỷ sinh quái Mộc
assert.equal(relation('木', '火'), 'feedsDay');    // quái Mộc sinh ngày Hoả
assert.equal(relation('木', '金'), 'dayControls'); // ngày Kim khắc quái Mộc
assert.equal(relation('木', '土'), 'controlsDay'); // quái Mộc khắc ngày Thổ

console.log('fortune-compass: OK');

// Lời bình trong ngày
{
  for (const t of TRIGRAMS) {
    const a = TRIGRAM_ADVICE[t.han];
    assert.ok(a && a.do.length >= 1 && a.avoid.length >= 1, t.han);
  }
  const hd = { tianShenType: '黄道', xiuLuck: '吉', yi: ['嫁娶'] };
  const bd = { tianShenType: '黑道', xiuLuck: '凶', yi: ['祭祀'] };
  assert.deepEqual(dayVerdict(hd, 'good'), { score: 3, level: 'great' });
  assert.equal(dayVerdict(hd, 'care').level, 'good');
  assert.equal(dayVerdict({ ...hd, xiuLuck: '凶' }, 'ok').level, 'fair');
  assert.equal(dayVerdict(bd, 'good').level, 'poor');
  assert.equal(dayVerdict(bd, 'care').level, 'bad');
  assert.equal(dayVerdict({ ...hd, yi: ['诸事不宜'] }, 'good').level, 'poor');
  console.log('fortune-compass verdict: OK');
}

// buildDayNote: ngày «nên Khai trương» gặp quẻ Cấn (khuyên «Khởi sự việc mới» là không nên) —
// hai nguồn nói khác nhau nên mỗi dòng phải mang nhãn nguồn của nó.
{
  const can = TRIGRAMS.find(t => t.han === '艮')!;
  const hours = [
    { zhi: '子', ganZhi: '甲子', start: '23:00', end: '00:59', type: '黄道', luck: '吉' },
    { zhi: '丑', ganZhi: '乙丑', start: '01:00', end: '02:59', type: '黑道', luck: '凶' },
    { zhi: '亥', ganZhi: '乙亥', start: '21:00', end: '22:59', type: '黄道', luck: '吉' },
  ];
  const note = buildDayNote({
    day: { tianShenType: '黄道', tianShen: '玉堂', xiu: '角', xiuLuck: '吉', yi: ['结网', '开市', '无', '嫁娶'], ji: ['安葬'], hours },
    trigram: can, dayElement: '火', zh: false,
    tr: (table, name) => viAlmanac(table, name, 'vi'), branch: z => ({ 子: 'Tý', 亥: 'Hợi' } as Record<string, string>)[z] ?? z,
    common: COMMON_ACTIVITIES,
  });
  assert.equal(note.verdict.level, 'great'); // hoàng đạo + sao tốt + Hoả sinh Thổ
  assert.ok(note.why.endsWith('ngày sinh quẻ'), note.why);
  // Lời khuyên quẻ trước, rồi lịch; việc hay gặp (cưới hỏi, khai trương) trước việc hiếm (đan lưới); bỏ «无»
  assert.deepEqual(note.doList.map(x => `${x.src}:${x.text}`), [
    'gua:Hoàn tất việc dở dang', 'gua:Nghỉ ngơi, tích sức', 'lich:Cưới hỏi', 'lich:Khai trương', 'lich:Đan lưới',
  ]);
  assert.ok(note.avoidList.some(x => x.src === 'gua' && x.text === 'Khởi sự việc mới'));
  assert.deepEqual(note.goodHours, ['Tý 23–01h', 'Hợi 21–23h']);
  const bad = buildDayNote({
    day: { tianShenType: '黄道', tianShen: '玉堂', xiu: '角', xiuLuck: '吉', yi: ['诸事不宜'], ji: [], hours: [] },
    trigram: can, dayElement: '火', zh: true, tr: (_t, n) => n, branch: z => z, common: COMMON_ACTIVITIES,
  });
  assert.equal(bad.verdict.level, 'poor');
  assert.deepEqual(bad.doList.map(x => x.src), ['gua', 'gua']); // «诸事不宜» không lọt vào «nên làm»
  assert.deepEqual(bad.avoidList[0], { text: '诸事不宜', src: 'lich' });
  console.log('fortune-compass day note: OK');
}
