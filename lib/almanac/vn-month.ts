/**
 * Tháng âm và thiên thần trực nhật theo lịch Việt Nam.
 *
 * Hoàng lịch Trung Quốc (và lunar-javascript) tra mười hai thần theo tháng TIẾT KHÍ; phần lớn lịch
 * Việt tra theo tháng ÂM LỊCH. Cùng một bảng, nhưng khoảng 16% số ngày cho kết quả ngược nhau
 * (ví dụ 10/2/2026, tức 23 tháng Chạp: hoàng đạo theo lịch Việt, hắc đạo theo tiết khí).
 * Trực và nghi/kỵ không nằm ở đây: vẫn theo tiết khí như thư viện.
 */
import { LunarUtil, Solar } from 'lunar-javascript';
import { usesVnLunar, VN_UNKNOWN_PROVINCE } from '@/lib/ziwei/cities-vn';
import { vnLunarDate } from '@/lib/ziwei/vn-lunar';

export function vnMonthInfo(year: number, month: number, day: number) {
  const l = Solar.fromYmd(year, month, day).getLunar();
  const v = usesVnLunar(VN_UNKNOWN_PROVINCE, year, month, day)
    ? vnLunarDate(year, month, day)
    : { year: l.getYear(), month: l.getMonth(), day: l.getDay() };
  const leap = v.month < 0; // tháng nhuận tra như tháng chính cùng số
  const m = Math.abs(v.month);

  // Các bảng của LunarUtil đánh số từ 1
  const { GAN, ZHI, SHENGXIAO, TIAN_SHEN } = LunarUtil;
  const yearGan = (v.year + 6) % 10;
  const yearZhi = (v.year + 8) % 12;
  const monthZhi = ZHI[((m + 1) % 12) + 1]; // tháng Giêng là Dần
  const dayZhi = ZHI.indexOf(l.getDayZhi()) - 1;
  const tianShen = TIAN_SHEN[((dayZhi + LunarUtil.ZHI_TIAN_SHEN_OFFSET[monthZhi]) % 12) + 1];
  const tianShenType = LunarUtil.TIAN_SHEN_TYPE[tianShen];

  return {
    year: v.year, month: m, leap, day: v.day,
    monthCn: LunarUtil.MONTH[m],
    dayCn: LunarUtil.DAY[v.day],
    yearGanZhi: GAN[yearGan + 1] + ZHI[yearZhi + 1],
    yearShengXiao: SHENGXIAO[yearZhi + 1],
    monthGanZhi: GAN[((yearGan * 2 + 1 + m) % 10) + 1] + monthZhi,
    tianShen,
    /** 黄道 | 黑道 */
    tianShenType,
    tianShenLuck: LunarUtil.TIAN_SHEN_TYPE_LUCK[tianShenType],
  };
}
