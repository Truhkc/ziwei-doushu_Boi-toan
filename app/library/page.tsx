/**
 * 古籍原典查询库 · 主页
 *
 * 列出所有收录古籍 + 全局搜索入口
 */

import Link from 'next/link';
import { ALL_BOOKS, TOTAL_PARAGRAPHS } from '@/lib/classics';
import LibrarySearch from './LibrarySearch';
import Bi from '@/components/Bi';

export const metadata = {
  // Tên sách giữ nguyên chữ Hán vì đó là nhan đề thật của tác phẩm; phần
  // dẫn dắt để tiếng Việt cho khớp người đọc mà trang hướng tới.
  title: 'Cổ tịch Tử Vi Đẩu Số · Toàn Thư, Toàn Tập, Cốt Tuỷ Phú | Gieo Quẻ',
  description:
    'Kho cổ tịch Tử Vi Đẩu Số, tra toàn văn: 《紫微斗数全集》 Toàn Tập, 《紫微斗数全书》 Toàn Thư, 《骨髓赋》 Cốt Tuỷ Phú — nguồn dẫn chứng của hệ Nghê Hải Hạ.',
  alternates: { canonical: '/library' },
  openGraph: { url: '/library', locale: 'vi_VN', type: 'website' },
};

/** Lời giới thiệu tiếng Việt; phần nguyên văn trong sách vẫn là chữ Hán */
const INTRO_VI: Record<string, { name: string; intro: string }> = {
  gusuifu: { name: 'Cốt Tuỷ Phú', intro: 'Bài phú cô đọng nhất của Tử Vi Đẩu Số, khoảng 1.500 chữ. Nghê Hải Hạ dẫn lại nhiều lần trong 《天纪》.' },
  quanji: { name: 'Tử Vi Đẩu Số Toàn Tập', intro: 'Một trong những sách gốc quan trọng nhất, tương truyền do Trần Đoàn đời Tống truyền lại. Nguồn dẫn chứng chính của 《天纪》.' },
  quanshu: { name: 'Tử Vi Đẩu Số Toàn Thư', intro: 'Cuốn sách mạch lạc nhất, do La Hồng Tiên biên soạn, chú trọng quan hệ giữa mười hai cung và tứ hoá.' },
};

export default function LibraryHomePage() {
  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '100vh' }}>
      {/* 顶栏 */}
      <div className="px-6 py-4 flex items-center justify-between"
        style={{ borderBottom: '1px solid rgba(184,146,42,0.15)', background: 'var(--bg-page)' }}>
        <Link href="/" style={{ fontSize: '12px', color: 'var(--ac)', letterSpacing: '0.06em', textDecoration: 'none' }}>
          ← <Bi vi="Trang chủ" zh="返回首页" />
        </Link>
        <div style={{ fontSize: '12px', color: 'var(--tx-3)', letterSpacing: '0.06em' }}>
          <Bi vi="Cổ tịch" zh="古籍原典库" />
        </div>
        <Link href="/chart" style={{ fontSize: '12px', color: 'var(--ac)', letterSpacing: '0.04em', textDecoration: 'none' }}>
          <Bi vi="Lập lá số" zh="起盘" /> →
        </Link>
      </div>

      {/* Hero */}
      <div className="text-center px-6 py-10 md:py-16">
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 700, color: 'var(--tx-0)', letterSpacing: '0.04em', marginBottom: '12px' }}>
          <Bi vi="Cổ tịch Tử Vi" zh="倪师方法论 · 古籍原典库" />
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--tx-2)', letterSpacing: '0.1em', maxWidth: '600px', margin: '0 auto', lineHeight: 1.7 }}>
          <Bi vi="Tra toàn văn sách gốc Tử Vi Đẩu Số." zh="紫微斗数权威古籍全文检索" /><br />
          <Bi vi="Hiện có" zh="收录" />{' '}
          <strong style={{ color: 'var(--ac)' }}>{ALL_BOOKS.length}</strong> <Bi vi="cuốn," zh="部古籍 · 共" /> <strong style={{ color: 'var(--ac)' }}>{TOTAL_PARAGRAPHS}</strong> <Bi vi="đoạn trích" zh="段精华" />
        </p>
      </div>

      {/* 搜索 */}
      <div className="max-w-2xl mx-auto px-6 mb-12">
        <LibrarySearch />
      </div>

      {/* 古籍列表 */}
      <div className="max-w-5xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ALL_BOOKS.map(book => (
            <Link
              key={book.slug}
              href={`/library/${book.slug}`}
              style={{
                display: 'block',
                background: 'var(--bg-card)',
                border: '1px solid rgba(184,146,42,0.2)',
                borderRadius: '14px',
                padding: '24px',
                textDecoration: 'none',
                transition: 'all 0.2s',
                boxShadow: '0 2px 8px rgba(184,146,42,0.06)',
              }}
              className="hover:shadow-lg"
            >
              <div style={{ fontSize: '12px', color: 'var(--tx-3)', letterSpacing: '0.04em', marginBottom: '6px' }}>
                <Bi vi="Đời Minh" zh={`${book.dynasty} · ${book.author.split(' ')[0]}`} />
              </div>
              <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--tx-0)', marginBottom: '10px', letterSpacing: '0.1em' }}>
                <Bi vi={INTRO_VI[book.slug]?.name ?? `《${book.title}》`} zh={`《${book.title}》`} />
              </div>
              <div style={{ fontSize: '14px', color: 'var(--tx-2)', lineHeight: 1.7, marginBottom: '14px' }}>
                <Bi vi={INTRO_VI[book.slug]?.intro ?? book.intro} zh={book.intro} />
              </div>
              <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: 'var(--tx-3)' }}>
                <span>{book.chapters.length} <Bi vi="chương" zh="章节" /></span>
                <span style={{ color: 'rgba(184,146,42,0.4)' }}>·</span>
                <span>{book.chapters.reduce((s, c) => s + c.paragraphs.length, 0)} <Bi vi="đoạn" zh="段精华" /></span>
              </div>
              <div style={{
                display: 'inline-flex',
                marginTop: '14px',
                fontSize: '12px',
                color: 'var(--ac)',
                letterSpacing: '0.04em',
                fontWeight: 500,
              }}>
                <Bi vi="Mở sách" zh="进入查阅" />
              </div>
            </Link>
          ))}
        </div>

        {/* 底部说明 */}
        <div style={{ marginTop: '60px', padding: '24px', background: 'rgba(184,146,42,0.05)', borderRadius: '10px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', color: 'var(--ac-dim)', fontWeight: 600, letterSpacing: '0.04em', marginBottom: '8px' }}>
            <Bi vi="Về kho sách này" zh="关于本库" />
          </div>
          <div style={{ fontSize: '12px', color: 'var(--tx-2)', lineHeight: 1.8, maxWidth: '600px', margin: '0 auto' }}>
            <Bi
              vi="Sách đều là bản khắc đời Minh, đã hết hạn bản quyền. Phần trích giữ nguyên chữ Hán."
              zh="所收录古籍均为公版（明代刊本），内容持续完善。"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
