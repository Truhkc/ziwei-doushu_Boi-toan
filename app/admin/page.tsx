import { redirect } from 'next/navigation';
import { isAdminAuthed, isAdminConfigured } from '@/lib/admin/auth';
import { isStoreConfigured, listChartViews } from '@/lib/log/store';
import AdminLogoutButton from './LogoutButton';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;

function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  // Giờ Việt Nam
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${vn.getUTCFullYear()}-${p(vn.getUTCMonth() + 1)}-${p(vn.getUTCDate())} ${p(vn.getUTCHours())}:${p(vn.getUTCMinutes())}`;
}

function fmtClock(h: number | null, m: number | null): string {
  if (h == null) return '—';
  return `${String(h).padStart(2, '0')}:${String(m ?? 0).padStart(2, '0')}`;
}

const SOURCE_LABEL: Record<string, string> = { chart: 'Lá số', heming: 'Hợp bàn' };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  // Chưa đặt mật khẩu → khu này khoá hẳn, chỉ dẫn cách mở
  if (!isAdminConfigured()) {
    return (
      <Shell>
        <h1 style={h1}>Khu quản trị chưa mở</h1>
        <p style={muted}>
          Chưa đặt biến môi trường <code>ADMIN_PASSWORD</code> trên Vercel. Đặt mật khẩu (ít nhất 6
          ký tự) rồi triển khai lại thì mới vào được đây. Trước khi đặt, khu này khoá với tất cả —
          kể cả bạn.
        </p>
      </Shell>
    );
  }

  if (!(await isAdminAuthed())) redirect('/admin/login');

  const { p } = await searchParams;
  const page = Math.max(parseInt(p || '1', 10) || 1, 1);
  const offset = (page - 1) * PAGE_SIZE;

  if (!isStoreConfigured()) {
    return (
      <Shell>
        <Header total={null} />
        <p style={muted}>
          Đã đăng nhập, nhưng chưa nối cơ sở dữ liệu nên chưa có gì để hiển thị. Đặt biến{' '}
          <code>DATABASE_URL</code> trên Vercel (một Postgres bất kỳ: Neon, Supabase, Vercel
          Postgres…) rồi triển khai lại; từ đó mọi lượt lập lá số sẽ được ghi vào đây.
        </p>
      </Shell>
    );
  }

  const { rows, total } = await listChartViews(PAGE_SIZE, offset);
  const lastPage = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  return (
    <Shell>
      <Header total={total} />
      {rows.length === 0 ? (
        <p style={muted}>Chưa có lượt lập lá số nào được ghi.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                {['Thời điểm (giờ VN)', 'Tên', 'Ngày sinh', 'Giờ', 'Giới', 'Nơi sinh', 'Nguồn'].map(
                  h => (
                    <th key={h} style={th}>
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id}>
                  <td style={td}>{fmtTime(r.createdAt)}</td>
                  <td style={td}>{r.name || <span style={{ color: 'var(--tx-3)' }}>—</span>}</td>
                  <td style={td}>{r.birthDate}</td>
                  <td style={td}>{fmtClock(r.clockHour, r.clockMinute)}</td>
                  <td style={td}>{r.gender === 'female' ? 'Nữ' : 'Nam'}</td>
                  <td style={td}>
                    {[r.province, r.city].filter(Boolean).join(' · ') || (
                      <span style={{ color: 'var(--tx-3)' }}>—</span>
                    )}
                  </td>
                  <td style={td}>
                    {SOURCE_LABEL[r.source] || r.source}
                    {r.role === 'a' || r.role === 'b' ? ` (${r.role.toUpperCase()})` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {lastPage > 1 && (
        <div style={{ display: 'flex', gap: 10, marginTop: 20, alignItems: 'center' }}>
          {page > 1 && (
            <a href={`/admin?p=${page - 1}`} style={pageLink}>
              ‹ Trước
            </a>
          )}
          <span style={{ fontSize: 12, color: 'var(--tx-3)' }}>
            Trang {page}/{lastPage}
          </span>
          {page < lastPage && (
            <a href={`/admin?p=${page + 1}`} style={pageLink}>
              Sau ›
            </a>
          )}
        </div>
      )}
    </Shell>
  );
}

function Header({ total }: { total: number | null }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        marginBottom: 18,
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <h1 style={h1}>
        Sổ lập lá số{' '}
        {total != null && <span style={{ color: 'var(--tx-3)', fontWeight: 400 }}>· {total} lượt</span>}
      </h1>
      <AdminLogoutButton />
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'var(--bg-0)',
        color: 'var(--tx-0)',
        padding: '32px 20px',
      }}
    >
      <div style={{ maxWidth: 920, margin: '0 auto' }}>{children}</div>
    </main>
  );
}

const h1: React.CSSProperties = { fontSize: 20, fontWeight: 600, margin: 0 };
const muted: React.CSSProperties = { color: 'var(--tx-2)', fontSize: 13, lineHeight: 1.7 };
const th: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 10px',
  borderBottom: '1px solid var(--bdr-med)',
  color: 'var(--tx-3)',
  fontWeight: 500,
  whiteSpace: 'nowrap',
};
const td: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--bdr)',
  whiteSpace: 'nowrap',
};
const pageLink: React.CSSProperties = {
  fontSize: 13,
  color: 'var(--ac)',
  textDecoration: 'none',
  padding: '4px 10px',
  border: '1px solid var(--bdr-med)',
  borderRadius: 8,
};
