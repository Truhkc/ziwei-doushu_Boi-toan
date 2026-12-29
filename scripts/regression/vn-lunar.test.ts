/**
 * Người sinh ở Việt Nam: âm lịch tính theo UTC+7, giờ sinh theo đồng hồ của thời đó.
 */
import assert from 'node:assert/strict';
import { Solar } from 'lunar-javascript';
import { generateChart, matchesChineseLunar } from '../../lib/ziwei/algorithm';
import { usesVnLunar, vnClockOffset, VN_PROVINCES } from '../../lib/ziwei/cities-vn';
import { formToBirthInfo } from '../../lib/ziwei/share';
import { vnLunarDate } from '../../lib/ziwei/vn-lunar';
import type { BirthFormState } from '../../components/BirthForm';

const lunar = (y: number, m: number, d: number) => Object.values(vnLunarDate(y, m, d)).join('/');

// ── 1) mốc lịch đã biết (Tết Việt Nam khác Tết Trung Quốc ở 1968, 1969, 1985, 2007, 2030) ──
for (const [y, m, d] of [[1968, 1, 29], [1969, 2, 16], [1985, 1, 21], [2007, 2, 17], [2024, 2, 10], [2025, 1, 29], [2026, 2, 17], [2030, 2, 2]]) {
  assert.equal(lunar(y, m, d), `${y}/1/1`, `Tết ${y} phải là ${d}/${m}`);
}
assert.equal(lunar(1985, 3, 21), '1985/-2/1', 'Việt Nam nhuận tháng 2 năm 1985, Trung Quốc nhuận tháng 10 năm 1984');
assert.equal(lunar(2025, 7, 25), '2025/-6/1', 'nhuận tháng 6 năm 2025');

// ── 2) quét từng ngày: lịch liền mạch, chỉ lệch lịch Trung Quốc trong đúng 23 đợt đã biết ──
let diff = 0;
let runs = 0;
let prevDiffers = false;
let prevDay = 0;
for (let t = Date.UTC(1968, 0, 1); t <= Date.UTC(2026, 11, 28); t += 86_400_000) {
  const g = new Date(t);
  const [y, m, d] = [g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate()];
  const v = vnLunarDate(y, m, d);
  assert.ok(prevDay === 0 || v.day === prevDay + 1 || (v.day === 1 && prevDay >= 29), `${y}-${m}-${d}: ngày âm nhảy cóc`);
  prevDay = v.day;
  const c = Solar.fromYmd(y, m, d).getLunar();
  const differs = v.year !== c.getYear() || v.month !== c.getMonth() || v.day !== c.getDay();
  if (differs) diff++;
  if (differs && !prevDiffers) runs++;
  prevDiffers = differs;
}
assert.deepEqual({ diff, runs }, { diff: 837, runs: 23 });

// ── 3) lá số ──
const at = (y: number, m: number, d: number, province?: string, hour = 4) =>
  generateChart({ year: y, month: m, day: d, hour, gender: 'male', province });
const strip = ({ birthInfo: _b, lunarInfo: _l, ...rest }: ReturnType<typeof at>) => rest;

const vn85 = at(1985, 1, 25, 'Hà Nội');
assert.deepEqual([vn85.lunarInfo.lunarYear, vn85.lunarInfo.lunarMonth, vn85.lunarInfo.lunarDay], [1985, 1, 5]);
assert.deepEqual([vn85.lunarInfo.yearStem, vn85.lunarInfo.yearBranch], [1, 1], 'Ất Sửu, không phải Giáp Tý');
assert.deepEqual([vn85.mingGongBranch, vn85.wuxingJu, vn85.ziweiPos], [10, 5, 2], 'Mệnh Tuất, Thổ ngũ cục, Tử Vi ở Dần');
assert.equal(matchesChineseLunar(vn85), false, 'lá số này không được lấy bài luận lập theo lịch Trung Quốc');
assert.equal(at(1985, 1, 25).lunarInfo.lunarYear, 1984, 'gọi thẳng generateChart không kèm nơi sinh thì theo lịch Trung Quốc');
assert.equal(at(1985, 1, 25, '北京').lunarInfo.lunarYear, 1984, 'sinh ở Trung Quốc thì theo lịch Trung Quốc');

// Ngày hai lịch trùng nhau thì chọn Hà Nội hay không cũng phải ra cùng một lá số, kể cả tháng nhuận
const samples: number[] = Array.from({ length: 80 }, (_, i) => Date.UTC(1968, 0, 5) + i * 263 * 86_400_000);
for (let i = 0; i < 30; i += 3) samples.push(Date.UTC(2017, 6, 23 + i), Date.UTC(2025, 6, 25 + i));
samples.push(Date.UTC(2017, 7, 21)); // 30 tháng 6 nhuận
let same = 0;
samples.forEach((t, i) => {
  const g = new Date(t);
  const [y, m, d] = [g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate()];
  const withPlace = at(y, m, d, 'Hà Nội', i % 12);
  if (!matchesChineseLunar(withPlace)) return;
  same++;
  assert.deepEqual(strip(withPlace), strip(at(y, m, d, undefined, i % 12)), `${y}-${m}-${d}`);
});
assert.ok(same > 90, String(same));

// Ngày 30 mà tháng đó bên Trung Quốc chỉ có 29 ngày: ngày âm và tuổi vẫn phải đúng
let borrowed = 0;
for (let t = Date.UTC(1968, 0, 1); t <= Date.UTC(2026, 11, 28); t += 86_400_000) {
  const g = new Date(t);
  const [y, m, d] = [g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate()];
  const v = vnLunarDate(y, m, d);
  if (v.day !== 30 || v.month < 0 || Solar.fromYmd(y, m, d).getLunar().getDay() === 30) continue;
  borrowed++;
  const a = at(y, m, d, 'Hà Nội');
  assert.equal(a.lunarInfo.lunarDay, 30);
  if (d > 1) assert.equal(a.currentAge, at(y, m, d - 1, 'Hà Nội').currentAge, `${y}-${m}-${d}: tuổi phải như người sinh hôm trước`);
}
assert.ok(borrowed > 0);

// ── 4) lịch và giờ của hai miền ──
assert.equal(VN_PROVINCES.length, 63);
assert.equal(usesVnLunar('Hà Nội', 1968, 1, 29), true);
assert.equal(usesVnLunar('Cần Thơ', 1968, 1, 29), false, 'miền Nam năm 1968 ăn Tết 30/1');
assert.equal(usesVnLunar('Cần Thơ', 1985, 1, 21), true);
assert.equal(vnClockOffset('Cần Thơ', 1970, 5, 1), 480);
assert.equal(vnClockOffset('Hà Nội', 1970, 5, 1), 420);
assert.equal(vnClockOffset('Cần Thơ', 1975, 6, 12), 480);
assert.equal(vnClockOffset('Cần Thơ', 1975, 6, 13), 420);
assert.equal(vnClockOffset('Quảng Trị', 1970, 5, 1), 480);
assert.equal(vnClockOffset('Quảng Bình', 1970, 5, 1), 420);

const form = (year: string, province: string, longitude: number, clockHour: string, clockMinute: string): BirthFormState => ({
  name: '', year, month: '5', day: '9', clockHour, clockMinute, unknownTime: false,
  province, city: province, longitude, utcOffsetMinutes: 420, gender: 'male',
});
// Bỏ trống nơi sinh: vẫn là người Việt, kể cả link chia sẻ cũ còn mang 120°E / UTC+8
for (const old of [{ longitude: 105, utcOffsetMinutes: 420 }, { longitude: 120, utcOffsetMinutes: 480 }]) {
  const c = generateChart(formToBirthInfo({ ...form('1985', '', 0, '8', '0'), month: '1', day: '25', ...old }));
  assert.deepEqual([c.mingGongBranch, c.wuxingJu, c.birthInfo.hour], [vn85.mingGongBranch, vn85.wuxingJu, 4]);
}

const pick = (f: BirthFormState) => { const b = formToBirthInfo(f); return [b.day, b.hour]; };
assert.deepEqual(pick(form('1970', 'TP. Hồ Chí Minh', 106.7, '13', '30')), [9, 6], 'Sài Gòn 1970, 13:30 là giờ Ngọ');
assert.deepEqual(pick(form('1980', 'TP. Hồ Chí Minh', 106.7, '13', '30')), [9, 7], 'từ 1975 trở đi 13:30 là giờ Mùi');
assert.deepEqual(pick(form('1970', 'Hà Nội', 105.85, '13', '30')), [9, 7], 'Hà Nội 1970 đã dùng UTC+7');
assert.deepEqual(pick(form('1970', 'TP. Hồ Chí Minh', 106.7, '0', '30')), [9, 0], '0:30 lùi về 23:37 hôm trước, vẫn là giờ Tý của ngày 9');

console.log(`[vn-lunar] ${diff} ngày lệch lịch trong ${runs} đợt; ${same} lá số trùng khớp; ${borrowed} ngày 30 phải mượn năm`);
