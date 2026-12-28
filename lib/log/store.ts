import 'server-only';
import { Pool } from 'pg';

/**
 * Kho ghi lại lượt lập lá số.
 *
 * Chỉ lưu đúng những gì người dùng TỰ NHẬP vào form — tên (nếu có), ngày giờ
 * sinh, nơi sinh — cùng thời điểm lập. KHÔNG lấy IP, không vân tay thiết bị,
 * không gì nhận dạng được người ta ngoài thứ họ chủ động điền. Đây là ranh
 * giới giữa việc chủ web ghi lại lượt dùng (bình thường, có nêu trong chính
 * sách) và theo dõi lén (không làm).
 *
 * Lưu vào Postgres. Chưa cấu hình DATABASE_URL thì mọi hàm ở đây lặng lẽ
 * không làm gì — web vẫn chạy bình thường, chỉ là không ghi. Nhờ vậy bộ kiểm
 * thử và bản dựng không bắt buộc phải có cơ sở dữ liệu.
 */

export interface ChartView {
  id: number;
  createdAt: string;
  name: string | null;
  /** Ngày sinh người dùng nhập (trước khi đổi ngày tử/sửu), dạng YYYY-MM-DD */
  birthDate: string;
  clockHour: number | null;
  clockMinute: number | null;
  gender: 'male' | 'female';
  province: string | null;
  city: string | null;
  /** Lập ở trang nào: 'chart' lá số đơn, 'heming' hợp bàn */
  source: string;
  /** 'self' người đó tự xem, hay 'a'/'b' là một vế của hợp bàn */
  role: string | null;
}

export interface NewChartView {
  name?: string | null;
  birthDate: string;
  clockHour?: number | null;
  clockMinute?: number | null;
  gender: 'male' | 'female';
  province?: string | null;
  city?: string | null;
  source: string;
  role?: string | null;
}

/**
 * Chuỗi kết nối Postgres.
 *
 * Đọc cả DATABASE_URL lẫn POSTGRES_URL vì tuỳ cách tạo mà Vercel đặt tên
 * khác nhau: tích hợp Neon thường đặt DATABASE_URL, Vercel Postgres cũ đặt
 * POSTGRES_URL. Chấp nhận cả hai thì tạo DB bằng đường nào cũng chạy, người
 * dùng khỏi phải đoán đúng tên biến.
 */
function connString(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL;
}

export function isStoreConfigured(): boolean {
  return !!connString();
}

/**
 * Pool dùng chung. Trên môi trường serverless mỗi lần gọi hàm có thể là một
 * tiến trình mới, nhưng trong cùng một tiến trình thì giữ lại một pool, tránh
 * mở liên tục. Gắn vào globalThis để bản build nóng (dev) không tạo pool mới
 * mỗi lần sửa code.
 */
const g = globalThis as unknown as { __chartViewPool?: Pool };

/**
 * Có bật TLS không.
 *
 * Postgres có host (Neon, Supabase, Vercel) hầu hết bắt buộc TLS; nhưng một
 * Postgres chạy ngay trên máy (localhost) thường KHÔNG có TLS, bật lên thì
 * bắt tay thất bại. Nên: localhost hoặc chuỗi ghi rõ sslmode=disable thì tắt,
 * còn lại thì bật nhưng nới kiểm tra chuỗi chứng chỉ (chứng chỉ của các nhà
 * cung cấp không phải lúc nào cũng nằm trong kho CA mặc định).
 */
function sslOption(): false | { rejectUnauthorized: boolean } {
  const url = connString() || '';
  if (/sslmode=disable/.test(url)) return false;
  if (/@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url)) return false;
  return { rejectUnauthorized: false };
}

export function pool(): Pool {
  if (!g.__chartViewPool) {
    g.__chartViewPool = new Pool({
      connectionString: connString(),
      ssl: sslOption(),
      max: 3,
    });
  }
  return g.__chartViewPool;
}

/** Tạo bảng nếu chưa có. Gọi một lần, kết quả nhớ lại để khỏi hỏi lại mỗi lần. */
let ensured: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  if (!ensured) {
    ensured = pool()
      .query(
        `CREATE TABLE IF NOT EXISTS chart_views (
           id          BIGSERIAL PRIMARY KEY,
           created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
           name        TEXT,
           birth_date  DATE NOT NULL,
           clock_hour  SMALLINT,
           clock_minute SMALLINT,
           gender      TEXT NOT NULL,
           province    TEXT,
           city        TEXT,
           source      TEXT NOT NULL,
           role        TEXT
         )`,
      )
      .then(() => undefined)
      .catch(err => {
        // Dựng bảng hỏng thì xoá nhớ để lần sau thử lại, đừng kẹt vĩnh viễn
        ensured = null;
        throw err;
      });
  }
  return ensured;
}

/** Cắt chuỗi về độ dài an toàn, rỗng thì trả null */
function clip(s: string | null | undefined, max: number): string | null {
  if (s == null) return null;
  const t = String(s).trim().slice(0, max);
  return t || null;
}

/**
 * Ghi một lượt lập lá số. Không bao giờ ném lỗi ra ngoài: ghi nhật ký là việc
 * phụ, hỏng thì thôi, tuyệt đối không được làm gãy việc chính của người dùng.
 * Trả về true nếu đã ghi được.
 */
export async function recordChartView(v: NewChartView): Promise<boolean> {
  if (!isStoreConfigured()) return false;
  try {
    await ensureTable();
    await pool().query(
      `INSERT INTO chart_views
         (name, birth_date, clock_hour, clock_minute, gender, province, city, source, role)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        clip(v.name, 80),
        v.birthDate,
        v.clockHour ?? null,
        v.clockMinute ?? null,
        v.gender === 'female' ? 'female' : 'male',
        clip(v.province, 40),
        clip(v.city, 40),
        clip(v.source, 20) ?? 'chart',
        clip(v.role, 10),
      ],
    );
    return true;
  } catch (err) {
    console.error('[log/store] ghi lượt xem thất bại:', err);
    return false;
  }
}

export interface ChartViewPage {
  rows: ChartView[];
  total: number;
}

/** Đọc một trang bản ghi, mới nhất trước. */
export async function listChartViews(limit = 50, offset = 0): Promise<ChartViewPage> {
  if (!isStoreConfigured()) return { rows: [], total: 0 };
  await ensureTable();
  const lim = Math.min(Math.max(limit, 1), 200);
  const off = Math.max(offset, 0);
  const [rowsRes, countRes] = await Promise.all([
    pool().query(
      `SELECT id, created_at, name, birth_date, clock_hour, clock_minute,
              gender, province, city, source, role
         FROM chart_views
        ORDER BY id DESC
        LIMIT $1 OFFSET $2`,
      [lim, off],
    ),
    pool().query(`SELECT count(*)::int AS n FROM chart_views`),
  ]);
  const rows: ChartView[] = rowsRes.rows.map(r => ({
    id: r.id,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    name: r.name,
    birthDate:
      r.birth_date instanceof Date
        ? r.birth_date.toISOString().slice(0, 10)
        : String(r.birth_date).slice(0, 10),
    clockHour: r.clock_hour,
    clockMinute: r.clock_minute,
    gender: r.gender === 'female' ? 'female' : 'male',
    province: r.province,
    city: r.city,
    source: r.source,
    role: r.role,
  }));
  return { rows, total: countRes.rows[0]?.n ?? 0 };
}
