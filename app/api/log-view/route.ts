/**
 * POST /api/log-view —— ghi lại một lượt lập lá số.
 *
 * Trình duyệt gọi endpoint này (qua navigator.sendBeacon) ngay khi người dùng
 * lập xong một lá số. Chỉ nhận đúng các trường người dùng tự nhập vào form.
 *
 * Luôn trả 204 thật nhanh, kể cả khi chưa cấu hình cơ sở dữ liệu hay dữ liệu
 * gửi lên không hợp lệ: đây là việc phụ ở hậu trường, không được để nó ảnh
 * hưởng gì tới người đang dùng web. Không bao giờ trả lỗi ra ngoài.
 */
import { recordChartView, type NewChartView } from '@/lib/log/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function pickDate(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [, y, mo, d] = m;
  const yi = +y, mi = +mo, di = +d;
  if (yi < 1900 || yi > 2100 || mi < 1 || mi > 12 || di < 1 || di > 31) return null;
  return v;
}

function pickInt(v: unknown, lo: number, hi: number): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? parseInt(v, 10) : NaN;
  if (!Number.isFinite(n) || n < lo || n > hi) return null;
  return Math.trunc(n);
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = (await req.json()) as Record<string, unknown>;

    const birthDate = pickDate(body.birthDate);
    const gender = body.gender === 'female' ? 'female' : body.gender === 'male' ? 'male' : null;
    // Thiếu hai thứ tối thiểu này thì bản ghi vô nghĩa, bỏ qua lặng lẽ
    if (!birthDate || !gender) return new Response(null, { status: 204 });

    const view: NewChartView = {
      name: typeof body.name === 'string' ? body.name : null,
      birthDate,
      clockHour: pickInt(body.clockHour, 0, 23),
      clockMinute: pickInt(body.clockMinute, 0, 59),
      gender,
      province: typeof body.province === 'string' ? body.province : null,
      city: typeof body.city === 'string' ? body.city : null,
      source: typeof body.source === 'string' ? body.source : 'chart',
      role: typeof body.role === 'string' ? body.role : null,
    };

    await recordChartView(view);
  } catch {
    // Dữ liệu méo, JSON hỏng, DB trục trặc — đều nuốt, không phiền người dùng
  }
  return new Response(null, { status: 204 });
}
