'use client';
import Link from 'next/link';
import { useI18n } from '@/components/LocaleProvider';
import SiteMenu from '@/components/SiteMenu';

/** Thanh đầu trang của các trang con: đường lui, tên trang và menu chức năng. */
export default function SubpageHeader({ title, back }: {
  title: React.ReactNode;
  /** Mặc định lui về trang chủ */
  back?: { href: string; label: React.ReactNode };
}) {
  const { locale } = useI18n();
  return (
    <header className="subpage-header">
      <Link href={back?.href ?? '/'} className="subpage-back">
        <span aria-hidden style={{ fontSize: 16 }}>‹</span>
        <span>{back?.label ?? (locale === 'zh' ? '首页' : 'Trang chủ')}</span>
      </Link>
      <span className="subpage-title">{title}</span>
      <SiteMenu />
    </header>
  );
}
