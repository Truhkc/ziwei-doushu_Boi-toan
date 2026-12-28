/**
 * POST /api/admin/login   —— đăng nhập khu quản trị
 * DELETE /api/admin/login  —— đăng xuất
 *
 * Nhận mật khẩu, so với ADMIN_PASSWORD. Đúng thì đặt cookie phiên httpOnly;
 * cookie chứa chữ ký HMAC chứ không chứa mật khẩu.
 */
import { NextResponse } from 'next/server';
import {
  SESSION_COOKIE,
  isAdminConfigured,
  passwordMatches,
  sessionValue,
} from '@/lib/admin/auth';
import { clearLoginTries, countLoginTry } from '@/lib/admin/login-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax' as const,
  path: '/',
  // 30 ngày; hết hạn thì đăng nhập lại
  maxAge: 60 * 60 * 24 * 30,
};

export async function POST(req: Request): Promise<Response> {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Khu quản trị chưa đặt mật khẩu (ADMIN_PASSWORD).' },
      { status: 503 },
    );
  }

  const wait = await countLoginTry(req);
  if (wait > 0) {
    return NextResponse.json(
      { ok: false, error: `Thử sai quá nhiều lần. Đợi khoảng ${Math.ceil(wait / 60)} phút rồi thử lại.` },
      { status: 429, headers: { 'Retry-After': String(wait) } },
    );
  }

  let password = '';
  try {
    const body = (await req.json()) as { password?: unknown };
    if (typeof body.password === 'string') password = body.password;
  } catch {
    // body hỏng = coi như sai mật khẩu
  }

  if (!passwordMatches(password)) {
    return NextResponse.json({ ok: false, error: 'Sai mật khẩu.' }, { status: 401 });
  }

  await clearLoginTries(req);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, sessionValue(), COOKIE_OPTS);
  return res;
}

export async function DELETE(): Promise<Response> {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', { ...COOKIE_OPTS, maxAge: 0 });
  return res;
}
