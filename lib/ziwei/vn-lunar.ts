/**
 * Âm lịch Việt Nam. Cùng quy tắc với âm lịch Trung Quốc (tháng bắt đầu ngày trăng mới, tháng 11
 * chứa Đông chí, tháng không có trung khí là tháng nhuận) nhưng xác định "ngày" theo UTC+7 thay vì
 * UTC+8, nên có đợt lệch một ngày, một tháng, thậm chí một năm (Tết 1985: 21/1 so với 20/2).
 *
 * Thời điểm trăng mới và trung khí lấy từ lunar-javascript (trả về giờ Bắc Kinh).
 */
import { ShouXingUtil } from 'lunar-javascript';

export interface RawLunarDate {
  year: number;
  /** Số âm = tháng nhuận, cùng quy ước với lunar-javascript */
  month: number;
  day: number;
}

// Ngày đếm từ 1/1/2000; trừ 1/24 ngày để đổi giờ Bắc Kinh sang giờ Việt Nam
const vnDay = (beijing: number) => Math.floor(beijing + 0.5 - 1 / 24);
const newMoon = (k: number) => vnDay(ShouXingUtil.shuoHigh(k * 2 * Math.PI));
/** Trung khí thứ j; j = 0 là Xuân phân 1999 */
const midTerm = (j: number) => vnDay(ShouXingUtil.qiHigh((j * Math.PI) / 6));
const solsticeTerm = (year: number) => 9 + 12 * (year - 1999);

/** Số thứ tự của tháng âm chứa ngày n */
function monthIndex(n: number): number {
  let k = Math.floor((n - 6) / 29.5306) + 1;
  while (newMoon(k) > n) k--;
  return k;
}

export function vnLunarDate(year: number, month: number, day: number): RawLunarDate {
  const n = Date.UTC(year, month - 1, day) / 86_400_000 - 10_957;
  const k = monthIndex(n);
  // Năm có Đông chí mở đầu chu kỳ chứa ngày này
  const y = k < monthIndex(midTerm(solsticeTerm(year))) ? year - 1 : year;
  const first = monthIndex(midTerm(solsticeTerm(y)));
  const next = monthIndex(midTerm(solsticeTerm(y + 1)));

  let leap = Infinity;
  if (next - first === 13) {
    const hasMidTerm = (i: number) => [-1, 0, 1].some(d => {
      const t = midTerm(solsticeTerm(y) + i + d);
      return t >= newMoon(first + i) && t < newMoon(first + i + 1);
    });
    leap = 1;
    while (hasMidTerm(leap)) leap++;
  }

  const i = k - first;
  const m = 11 + i - (i >= leap ? 1 : 0);
  const monthNo = m > 12 ? m - 12 : m;
  return { year: m > 12 ? y + 1 : y, month: i === leap ? -monthNo : monthNo, day: n - newMoon(k) + 1 };
}
