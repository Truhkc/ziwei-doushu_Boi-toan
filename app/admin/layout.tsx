import type { Metadata } from 'next';

/**
 * Khu quản trị: KHÔNG cho công cụ tìm kiếm đụng tới, và KHÔNG khai canonical
 * ra ngoài — nó không phải nội dung công khai. robots noindex + nofollow để
 * Google không bao giờ hiện nó trong kết quả tìm kiếm.
 */
export const metadata: Metadata = {
  title: 'Quản trị',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
