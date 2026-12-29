import type { Locale } from '@/lib/i18n/terms';

/**
 * Các khu vực của trang, dùng cho menu, các ô khu vực ở trang chủ và footer.
 *
 * Bản gốc ở đây là lộ trình sản phẩm của dự án thượng nguồn (Thiên Kỷ /
 * Địa Kỷ / Nhân Kỷ, kèm tháng ra mắt). Đó là kế hoạch của họ, không phải
 * của site này, nên thay bằng đúng những route repo này thực sự phục vụ.
 *
 * /knowledge cố tình không có ở đây: trang danh sách chạy được nhưng mọi
 * link chi tiết đều 404, vì STAR_DB trong lib/ziwei/db-analysis.ts là bản
 * giữ chỗ rỗng (thư viện đoán ngữ không thuộc phạm vi mã nguồn mở).
 */
const SECTIONS_VI = [
  {
    key: 'chart',
    name: 'Lá số',
    desc: '14 chính tinh · 12 cung · tứ hoá · đại hạn lưu niên',
    icon: '◉',
    href: '/chart',
  },
  {
    key: 'heming',
    name: 'Hợp bàn',
    desc: 'Đối chiếu hai lá số · song cung Phu Thê và Phúc Đức',
    icon: '⊙',
    href: '/heming',
  },
  {
    key: 'lich',
    name: 'Ngày hoàng đạo',
    desc: 'La bàn chọn ngày · nên kiêng · chọn ngày theo việc',
    icon: '☷',
    href: '/lich',
  },
  {
    key: 'library',
    name: 'Cổ tịch',
    desc: 'Toàn Thư · Toàn Tập · Cốt Tuỷ Phú · tìm toàn văn',
    icon: '⊕',
    href: '/library',
  },
  {
    // Trang tĩnh gộp từ repo gieo-que (public/kinh-dich.html), không qua router của Next
    key: 'kinhdich',
    name: 'Gieo quẻ',
    desc: 'Gieo quẻ Kinh Dịch · 64 quẻ · hào động',
    icon: '☯',
    href: '/kinh-dich.html',
  },
  {
    key: 'bazi',
    name: 'Bát tự',
    desc: 'Tứ trụ · thập thần · ngũ hành · đại vận · AI luận',
    icon: '☰',
    href: '/bat-tu',
  },
  {
    key: 'xemngay',
    name: 'Xem ngày',
    desc: 'Hoàng đạo · nên / kiêng · giờ tốt · chọn ngày',
    icon: '◷',
    href: '/xem-ngay',
  },
];

const SECTIONS_ZH: typeof SECTIONS_VI = [
  {
    key: 'chart',
    name: '排盘',
    desc: '14 主星 · 12 宫 · 四化 · 大限流年',
    icon: '◉',
    href: '/chart',
  },
  {
    key: 'heming',
    name: '合盘',
    desc: '双盘对照 · 夫妻宫与福德宫联参',
    icon: '⊙',
    href: '/heming',
  },
  {
    key: 'lich',
    name: '黄道吉日',
    desc: '罗盘择日 · 宜忌 · 按事择日',
    icon: '☷',
    href: '/lich',
  },
  {
    key: 'library',
    name: '古籍',
    desc: '全书 · 全集 · 骨髓赋 · 全文检索',
    icon: '⊕',
    href: '/library',
  },
  {
    key: 'kinhdich',
    name: '易经占卜',
    desc: '六十四卦 · 动爻',
    icon: '☯',
    href: '/kinh-dich.html',
  },
  {
    key: 'bazi',
    name: '八字',
    desc: '四柱 · 十神 · 五行 · 大运 · AI 解读',
    icon: '☰',
    href: '/bat-tu',
  },
  {
    key: 'xemngay',
    name: '黄历',
    desc: '黄道 · 宜忌 · 吉时 · 择日',
    icon: '◷',
    href: '/xem-ngay',
  },
];

export const SECTIONS: Record<Locale, typeof SECTIONS_VI> = { vi: SECTIONS_VI, zh: SECTIONS_ZH };
