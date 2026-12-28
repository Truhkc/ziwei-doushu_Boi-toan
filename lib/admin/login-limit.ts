import 'server-only';
import { createHmac } from 'node:crypto';
import { checkRateLimit, clientKey } from '@/lib/ai/ratelimit';
import { isStoreConfigured, pool } from '@/lib/log/store';

/**
 * Chặn dò mật khẩu khu quản trị: mỗi địa chỉ mạng được thử 5 lần trong 15 phút.
 *
 * Đếm trong Postgres vì trên Vercel mỗi máy chủ có bộ nhớ riêng, đếm trong bộ nhớ thì
 * kẻ dò chỉ cần gọi song song là lách được. Địa chỉ mạng được băm bằng khoá, không lưu
 * dạng đọc được, và dòng hết hạn bị xoá ở lần đăng nhập kế tiếp.
 *
 * shortcut: chỉ đếm theo từng địa chỉ, kẻ có rất nhiều địa chỉ vẫn thử được chậm;
 * vì vậy ADMIN_PASSWORD vẫn phải dài. Cần chặt hơn thì bật giới hạn trong Vercel Firewall.
 */
const MAX_TRIES = 5;
const WINDOW_MS = 15 * 60_000;

function who(req: Request): string {
  return createHmac('sha256', process.env.ADMIN_PASSWORD || '').update(clientKey(req)).digest('hex');
}

/** Tính một lần thử. Trả về số giây phải đợi, 0 là được thử. Gọi TRƯỚC khi so mật khẩu. */
export async function countLoginTry(req: Request): Promise<number> {
  const key = who(req);
  if (isStoreConfigured()) {
    try {
      const db = pool();
      await db.query('CREATE TABLE IF NOT EXISTS admin_login_tries (who TEXT PRIMARY KEY, n INT NOT NULL, until TIMESTAMPTZ NOT NULL)');
      await db.query('DELETE FROM admin_login_tries WHERE until <= now()');
      // Tăng rồi mới đọc trong cùng một câu lệnh: gọi song song cũng không lọt thêm lần nào
      const { rows } = await db.query(
        `INSERT INTO admin_login_tries AS t (who, n, until) VALUES ($1, 1, now() + $2 * interval '1 millisecond')
         ON CONFLICT (who) DO UPDATE SET n = t.n + 1
         RETURNING n, ceil(extract(epoch FROM until - now()))::int AS wait`,
        [key, WINDOW_MS],
      );
      return rows[0].n > MAX_TRIES ? Math.max(1, rows[0].wait) : 0;
    } catch (err) {
      console.error('[admin] không đếm được lần đăng nhập trong cơ sở dữ liệu, đếm tạm trong bộ nhớ:', err);
    }
  }
  return checkRateLimit(`admin:${key}`, MAX_TRIES, WINDOW_MS).retryAfterSec;
}

/** Đăng nhập đúng thì xoá số lần đã thử. */
export async function clearLoginTries(req: Request): Promise<void> {
  if (!isStoreConfigured()) return;
  await pool().query('DELETE FROM admin_login_tries WHERE who = $1', [who(req)]).catch(() => {});
}
