import type { BirthInfo } from '@/lib/ziwei/types';

/**
 * Gửi một lượt lập lá số về server để ghi lại.
 *
 * Dùng navigator.sendBeacon: nó gửi ở hậu trường, không chờ phản hồi, và
 * không bị huỷ kể cả khi người dùng chuyển trang ngay sau đó — đúng tính chất
 * "việc phụ, không được cản việc chính". Lỡ có lỗi gì thì nuốt hết, người
 * dùng không bao giờ thấy.
 *
 * Ngày giờ ghi lại là ngày giờ NGƯỜI DÙNG NHẬP (origInput), không phải ngày
 * đã đổi theo quy tắc tử/sửu — để sổ ghi khớp với thứ họ gõ vào.
 */
export function logChartView(
  info: BirthInfo,
  source: 'chart' | 'heming',
  role?: 'self' | 'a' | 'b',
): void {
  if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return;

  try {
    const o = info.origInput;
    const y = o?.year ?? info.year;
    const m = o?.month ?? info.month;
    const d = o?.day ?? info.day;
    const birthDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

    const payload = {
      name: info.name || null,
      birthDate,
      clockHour: o?.clockHour ?? null,
      clockMinute: o?.clockMinute ?? null,
      gender: info.gender,
      province: info.province || null,
      city: info.city || null,
      source,
      role: role || null,
    };

    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    navigator.sendBeacon('/api/log-view', blob);
  } catch {
    // Không có gì để làm, và cũng không được làm gì ồn ào
  }
}
