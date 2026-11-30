'use client';
import { useRouter } from 'next/navigation';

export default function AdminLogoutButton() {
  const router = useRouter();
  const logout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' }).catch(() => {});
    router.replace('/admin/login');
    router.refresh();
  };
  return (
    <button
      onClick={logout}
      style={{
        fontSize: 12,
        color: 'var(--tx-2)',
        background: 'transparent',
        border: '1px solid var(--bdr-med)',
        borderRadius: 8,
        padding: '5px 12px',
        cursor: 'pointer',
      }}
    >
      Đăng xuất
    </button>
  );
}
