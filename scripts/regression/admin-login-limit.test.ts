/**
 * Chặn dò mật khẩu khu quản trị (lib/admin/login-limit.ts), gọi thẳng route đăng nhập.
 * Mặc định chạy đường đếm trong bộ nhớ; truyền sẵn globalThis.__chartViewPool thì chạy đường Postgres.
 */
import '../lib/server-only-stub';
import assert from 'node:assert/strict';

async function run(): Promise<void> {
  process.env.ADMIN_PASSWORD = 'mat-khau-dung';
  const { POST } = await import('../../app/api/admin/login/route');
  const login = (password: string, ip: string) => POST(new Request('http://x/api/admin/login', {
    method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify({ password }),
  }));

  for (let i = 0; i < 4; i++) assert.equal((await login('sai', '1.1.1.1')).status, 401);
  assert.equal((await login('mat-khau-dung', '1.1.1.1')).status, 200, 'lần thứ 5 đúng thì vẫn vào được');

  // Gọi song song cũng chỉ lọt đúng 5 lần
  const burst = await Promise.all(Array.from({ length: 30 }, () => login('sai', '2.2.2.2')));
  assert.equal(burst.filter(r => r.status === 401).length, 5);
  assert.equal(burst.filter(r => r.status === 429).length, 25);

  const blocked = await login('mat-khau-dung', '2.2.2.2');
  assert.equal(blocked.status, 429, 'đã bị chặn thì đúng mật khẩu cũng phải đợi');
  assert.ok(Number(blocked.headers.get('retry-after')) > 800);
  assert.ok(!blocked.headers.get('set-cookie'));
  assert.equal((await login('mat-khau-dung', '3.3.3.3')).status, 200, 'người ở địa chỉ khác không bị vạ lây');
}

// Có pool gắn sẵn thì giữ DATABASE_URL để chạy đường Postgres, không thì bỏ để khỏi đụng cơ sở dữ liệu thật
if (!(globalThis as { __chartViewPool?: unknown }).__chartViewPool) { delete process.env.DATABASE_URL; delete process.env.POSTGRES_URL; }
run().then(() => console.log('admin-login-limit: OK')).catch(e => { console.error(e); process.exit(1); });
