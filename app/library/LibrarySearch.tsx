'use client';

/**
 * 古籍库搜索框 — client component
 *
 * 输入 → 实时搜索 → 跳转 /library/search?q=xxx
 */

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/components/LocaleProvider';

export default function LibrarySearch() {
  const [q, setQ] = useState('');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const zh = useI18n().locale === 'zh';

  const submit = () => {
    const query = q.trim();
    if (!query) return;
    startTransition(() => {
      router.push(`/library/search?q=${encodeURIComponent(query)}`);
    });
  };

  return (
    <div style={{
      display: 'flex',
      gap: '8px',
      padding: '6px',
      background: 'var(--bg-card)',
      border: '1px solid rgba(184,146,42,0.3)',
      borderRadius: '12px',
      boxShadow: '0 4px 16px rgba(184,146,42,0.08)',
    }}>
      <input
        value={q}
        onChange={e => setQ(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && submit()}
        placeholder={zh ? '搜索古籍原文，如：七杀朝斗 / 双禄朝垣 / 化忌' : 'Gõ chữ Hán, ví dụ 七杀 hoặc 化忌'}
        aria-label={zh ? '搜索古籍' : 'Tìm trong cổ tịch'}
        style={{
          flex: 1,
          minWidth: 0,
          padding: '10px 14px',
          border: 'none',
          outline: 'none',
          fontSize: '14px',
          color: 'var(--tx-0)',
          background: 'transparent',
        }}
      />
      <button
        onClick={submit}
        disabled={isPending || !q.trim()}
        style={{
          padding: '10px 22px',
          borderRadius: '8px',
          border: 'none',
          background: 'linear-gradient(135deg, #d4a948 0%, #b8922a 100%)',
          color: '#1c1508',
          fontSize: '13px',
          fontWeight: 600,
          letterSpacing: '0.15em',
          cursor: q.trim() ? 'pointer' : 'not-allowed',
          opacity: q.trim() ? 1 : 0.5,
        }}
      >
        {isPending ? '…' : zh ? '搜索' : 'Tìm'}
      </button>
    </div>
  );
}
