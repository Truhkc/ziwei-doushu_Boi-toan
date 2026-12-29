'use client';
import { useI18n } from '@/components/LocaleProvider';

/** Chữ hai thứ tiếng dùng được trong trang dựng ở server (Cổ tịch). */
export default function Bi({ vi, zh }: { vi: React.ReactNode; zh: React.ReactNode }) {
  return <>{useI18n().locale === 'zh' ? zh : vi}</>;
}
