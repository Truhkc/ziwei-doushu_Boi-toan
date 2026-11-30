import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * Cổng đăng nhập cho khu quản trị.
 *
 * Mật khẩu KHÔNG nằm trong mã — đọc từ biến môi trường ADMIN_PASSWORD (đặt
 * trong phần Environment Variables của Vercel). Chưa đặt thì coi như khu quản
 * trị bị khoá hẳn: không ai vào được, kể cả chủ, cho tới khi đặt mật khẩu.
 * Thà khoá còn hơn mở toang.
 *
 * Cookie phiên không chứa mật khẩu mà chứa một chữ ký HMAC của mật khẩu đó.
 * Không đọc ngược ra được mật khẩu từ cookie, và không giả mạo được cookie
 * nếu không biết mật khẩu. So sánh bằng timingSafeEqual để không rò rỉ qua
 * thời gian phản hồi.
 */

const COOKIE = 'zw_admin';

export function isAdminConfigured(): boolean {
  return !!process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 6;
}

/** Chữ ký phiên: HMAC của một chuỗi cố định, khoá là mật khẩu. */
function token(): string {
  return createHmac('sha256', process.env.ADMIN_PASSWORD || '')
    .update('zw-admin-session-v1')
    .digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Mật khẩu người dùng nhập có đúng không. */
export function passwordMatches(input: string): boolean {
  if (!isAdminConfigured()) return false;
  return safeEqual(input, process.env.ADMIN_PASSWORD as string);
}

/** Giá trị cookie đặt sau khi đăng nhập đúng. */
export function sessionValue(): string {
  return token();
}

export const SESSION_COOKIE = COOKIE;

/** Phiên hiện tại đã đăng nhập chưa (đọc cookie). */
export async function isAdminAuthed(): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const jar = await cookies();
  const c = jar.get(COOKIE)?.value;
  return !!c && safeEqual(c, token());
}
