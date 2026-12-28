const isDev = process.env.NODE_ENV === 'development';

// connect-src 'self': mã lạ có chèn được vào trang cũng không fetch dữ liệu người xem ra ngoài được.
// shortcut: script-src còn 'unsafe-inline' vì Next chèn script inline; muốn bỏ phải dùng nonce, khiến mọi trang mất bản tĩnh.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:", // ảnh chia sẻ lá số (html2canvas)
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'", // không cho trang khác nhúng, kể cả /admin
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['lunar-javascript'],
  experimental: {
    // Ghi nhận rằng bản Next.js đang dùng đã được nâng theo khuyến nghị bảo
    // mật, để `next dev` thôi dừng lại nhắc ở mỗi lần khởi động.
    agentUpgrade: 'security',
  },
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
    }];
  },
};

module.exports = nextConfig;
