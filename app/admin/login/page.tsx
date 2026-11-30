'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Trang đăng nhập khu quản trị. Gửi mật khẩu tới /api/admin/login; đúng thì
 * server đặt cookie phiên rồi trang này chuyển sang /admin.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.replace('/admin');
        router.refresh();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error || 'Đăng nhập thất bại.');
    } catch {
      setError('Không gọi được máy chủ.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-0)',
        padding: 24,
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: '100%',
          maxWidth: 340,
          background: 'var(--bg-card)',
          border: '1px solid var(--bdr-med)',
          borderRadius: 16,
          padding: 28,
        }}
      >
        <h1 style={{ fontSize: 18, fontWeight: 600, marginBottom: 6, color: 'var(--tx-0)' }}>
          Khu quản trị
        </h1>
        <p style={{ fontSize: 12, color: 'var(--tx-3)', marginBottom: 20 }}>
          Nhập mật khẩu để xem sổ lập lá số.
        </p>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Mật khẩu"
          autoFocus
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 10,
            border: '1px solid var(--bdr-med)',
            background: 'var(--bg-0)',
            color: 'var(--tx-0)',
            fontSize: 14,
            marginBottom: 12,
          }}
        />
        {error && (
          <p style={{ color: 'var(--seal)', fontSize: 12, marginBottom: 12 }}>{error}</p>
        )}
        <button
          type="submit"
          disabled={busy || !password}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 10,
            border: 'none',
            background: 'var(--ac)',
            color: '#fff',
            fontSize: 14,
            fontWeight: 600,
            cursor: busy || !password ? 'not-allowed' : 'pointer',
            opacity: busy || !password ? 0.6 : 1,
          }}
        >
          {busy ? 'Đang kiểm tra…' : 'Đăng nhập'}
        </button>
      </form>
    </main>
  );
}
