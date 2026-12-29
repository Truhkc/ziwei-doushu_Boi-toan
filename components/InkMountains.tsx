'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * Tranh sơn thuỷ nền: núi chàm trong sương, mặt trời đỏ, tùng trên vách, thuyền buồm.
 *
 * Tranh vẽ sẵn thành ảnh (scripts/art/landscape.py), hai lớp: trời núi phía sau và vách đá
 * phía trước, để khi rê chuột hai lớp trượt lệch nhau. Ảnh sáng/tối do biến CSS chọn theo
 * data-theme (globals.css), nên khung hình đầu tiên đã đúng nền và chỉ tải ảnh đang dùng.
 *
 * `water={false}`: tranh tĩnh làm nền cho trang có nội dung, bỏ chim bay và gợn nước.
 * Không truyền `height` thì tranh phủ kín khối cha (hero trang chủ).
 */
const RIPPLE_MS = 2600;
const BIRDS = [[20, 40, 1.5], [62, 22, 1.2], [96, 48, 1], [138, 26, 1.1], [176, 54, 0.85]];

export default function InkMountains({
  height, opacity = 1, water = true,
}: { height?: number; opacity?: number; water?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    const onMove = (e: PointerEvent) =>
      ref.current?.style.setProperty('--shift', String((e.clientX / window.innerWidth) * 2 - 1));
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const addRipple = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setRipples(prev => [...prev.slice(-5), { id, x: e.clientX - box.left, y: e.clientY - box.top }]);
    setTimeout(() => setRipples(prev => prev.filter(r => r.id !== id)), RIPPLE_MS);
  };

  return (
    <div
      ref={ref}
      aria-hidden
      className={`ink-scene ${height ? '' : 'ink-scene-full'}`}
      style={{ height: height ?? '100%', opacity }}
    >
      <div className="ink-layer ink-layer-back" />
      {water && <svg viewBox="0 0 200 80" className="ink-birds">
        {BIRDS.map(([x, y, s], i) => (
          <g key={i} className="sky-bird" style={{ animationDelay: `${i * 0.8}s` }}>
            <path
              transform={`translate(${x} ${y}) scale(${s})`}
              d="M-9,-1 C-6,-5 -2.5,-4.6 0,0 C2.5,-4.6 6,-5 9,-1 C5.6,-3 2.6,-2 0,1.8 C-2.6,-2 -5.6,-3 -9,-1Z"
            />
          </g>
        ))}
      </svg>}
      <div className="ink-layer ink-layer-front" />
      {water && (
        <div className="ink-water" onPointerDown={addRipple}>
          {ripples.map(r => <i key={r.id} className="ink-ripple" style={{ left: r.x, top: r.y }} />)}
        </div>
      )}
    </div>
  );
}
