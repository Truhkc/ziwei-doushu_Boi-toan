'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/components/LocaleProvider';
import { SECTIONS } from '@/lib/sections';

/**
 * Menu các chức năng, dùng chung cho mọi trang: hàng ngang trên máy tính,
 * nút "Menu" mở bảng chọn trên màn hình hẹp.
 */
export default function SiteMenu() {
  const { locale } = useI18n();
  const path = usePathname();
  const ref = useRef<HTMLDetailsElement>(null);
  const here = (href: string) => (path === href || path.startsWith(`${href}/`) ? 'page' as const : undefined);
  const items = SECTIONS[locale];

  // <details> tự lo đóng mở bằng bàn phím; chỉ thiếu bấm ra ngoài, phím Esc và lúc đổi trang
  useEffect(() => {
    const close = () => ref.current?.removeAttribute('open');
    close();
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !ref.current?.open) return;
      close();
      ref.current.querySelector('summary')?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [path]);

  return (
    <>
      <div className="site-menu-row">
        {/* Trang chủ đã có nút "Lập lá số" ngay bên cạnh, không lặp lại */}
        {items.filter(s => path !== '/' || s.key !== 'chart').map(s => (
          <a key={s.key} href={s.href} className="nav-link" aria-current={here(s.href)}>{s.name}</a>
        ))}
      </div>
      <details ref={ref} className="site-menu">
        <summary>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
            <path d="M2 4h12M2 8h12M2 12h12" />
          </svg>
          {locale === 'zh' ? '菜单' : 'Menu'}
        </summary>
        <div className="site-menu-panel">
          {items.map(s => (
            <a key={s.key} href={s.href} aria-current={here(s.href)}>
              <span aria-hidden className="site-menu-icon">{s.icon}</span>
              {s.name}
            </a>
          ))}
        </div>
      </details>
    </>
  );
}
