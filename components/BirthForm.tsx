'use client';
import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { BirthInfo } from '@/lib/ziwei/types';
import { useI18n } from './LocaleProvider';
import { SHICHEN } from '@/lib/ziwei/constants';
import { useTheme } from '@/components/ThemeProvider';
import { CN_GROUP, DEFAULT_UTC_OFFSET_MINUTES, VN_GROUP, findProvince } from '@/lib/ziwei/locations';
import { VN_OFFSET } from '@/lib/ziwei/cities-vn';
import { birthUtcOffset, formToBirthInfo, calcTrueSolarBranch } from '@/lib/ziwei/share';

export interface BirthFormState {
  name: string;
  year: string;
  month: string;
  day: string;
  clockHour: string;
  clockMinute: string;
  unknownTime: boolean;
  province: string;
  city: string;
  longitude: number;
  /**
   * Độ lệch múi giờ nơi sinh (phút); 480 = giờ Bắc Kinh, 420 = Việt Nam.
   * Tuỳ chọn: vắng mặt thì coi như 480, giữ nguyên hành vi của dữ liệu gốc.
   */
  utcOffsetMinutes?: number;
  gender: 'male' | 'female';
}

interface BirthFormProps {
  onSubmit: (info: BirthInfo) => void;
  loading?: boolean;
  initialData?: Partial<BirthFormState>;
  onFormSave?: (data: BirthFormState) => void;
  /** 隐藏内部「立即起盘」按钮（合盘等场景由父级统一触发） */
  hideSubmit?: boolean;
}

const SHICHEN_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/** 检查日期是否合法 */
function isValidDate(y: number, m: number, d: number): boolean {
  if (!y || !m || !d) return false;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export default function BirthForm({ onSubmit, loading, initialData, onFormSave, hideSubmit }: BirthFormProps) {
  const { t, term } = useI18n();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [form, setForm] = useState<BirthFormState>({
    name: initialData?.name ?? '',
    year: initialData?.year ?? '',
    month: initialData?.month ?? '',
    day: initialData?.day ?? '',
    clockHour: initialData?.clockHour ?? '8',
    clockMinute: initialData?.clockMinute ?? '0',
    unknownTime: initialData?.unknownTime ?? false,
    province: initialData?.province ?? '',
    city: initialData?.city ?? '',
    longitude: initialData?.longitude ?? VN_OFFSET / 4,
    utcOffsetMinutes: initialData?.utcOffsetMinutes ?? VN_OFFSET,
    gender: initialData?.gender ?? 'male',
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // 表单状态变化时实时同步给父级（合盘等场景下父级靠这个收集双方数据）
  useEffect(() => {
    onFormSave?.({ ...form });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);

  const cityList = useMemo(() => {
    const prov = findProvince(form.province);
    return prov ? prov.cities : [];
  }, [form.province]);

  /** Chỉ bày ô thành phố khi thật sự có nhiều hơn một nơi để chọn */
  const needCity = cityList.length > 1;

  const utcOffset = birthUtcOffset(form);
  const branch = useMemo(() => {
    if (form.unknownTime) return 0;
    return calcTrueSolarBranch(
      parseInt(form.clockHour) || 0,
      parseInt(form.clockMinute) || 0,
      form.longitude,
      utcOffset,
    );
  }, [form.clockHour, form.clockMinute, form.longitude, utcOffset, form.unknownTime]);

  const offsetMin = Math.round((form.longitude - utcOffset / 4) * 4);
  const shichenInfo = SHICHEN[branch];

  // ─── 校验逻辑 ───────────────────────────────────────────
  const y = parseInt(form.year) || 0;
  const m = parseInt(form.month) || 0;
  const d = parseInt(form.day) || 0;

  const errors = {
    year: !form.year ? t('form.err.year')
      : y < 1900 || y > 2026 ? t('form.err.yearRange')
      : '',
    month: !form.month ? t('form.err.month') : '',
    day: !form.day ? t('form.err.day')
      : form.year && form.month && !isValidDate(y, m, d) ? t('form.err.dayInvalid', { m, d })
      : '',
  };
  const hasError = Object.values(errors).some(Boolean);

  // ─── 完成度（用于进度条） ────────────────────────────────
  const steps = [
    !!form.year && !!form.month && !!form.day && !errors.year && !errors.month && !errors.day,
    !!form.province && !!form.city,
    form.unknownTime || (!!form.clockHour && !!form.clockMinute),
    true, // 性别有默认值
  ];
  const completedSteps = steps.filter(Boolean).length;

  // ─── Summary chip：全部必填完成后显示 ───────────────────
  const showSummary = steps[0] && steps[2] && !hasError;
  const summaryText = showSummary
    ? [
        t('form.summaryDate', { d, m, y }),
        form.city || (form.province ? form.province : ''),
        form.unknownTime ? t('form.summaryUnknownTime') : t('form.shichen', { x: term(SHICHEN_NAMES[branch]) }),
        form.gender === 'male' ? t('form.genderMaleShort') : t('form.genderFemaleShort'),
      ].filter(Boolean).join(' · ')
    : '';

  const handleProvince = (prov: string) => {
    const provData = findProvince(prov);
    const firstCity = provData?.cities[0];
    setForm({
      ...form,
      province: prov,
      city: firstCity?.name || '',
      longitude: firstCity?.longitude ?? VN_OFFSET / 4,
      utcOffsetMinutes: provData ? provData.utcOffsetMinutes ?? DEFAULT_UTC_OFFSET_MINUTES : VN_OFFSET,
    });
  };

  const handleCity = (cityName: string) => {
    const prov = findProvince(form.province);
    const cityData = prov?.cities.find(c => c.name === cityName);
    setForm({ ...form, city: cityName, longitude: cityData?.longitude ?? 120 });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setTouched({ year: true, month: true, day: true });
    if (hasError) return;
    onFormSave?.({ ...form });
    // 统一走 lib/ziwei/share.ts 的转换：它负责晚子时换日（23:00–23:59 按次日排盘）。
    // 在这里手拼 BirthInfo 会绕过这条规则，使 /chart 与 /heming 对同一份输入排出相差一天的盘。
    onSubmit(formToBirthInfo(form));
  };

  // ─── 样式变量 ────────────────────────────────────────────
  // ── Bảng màu "vàng kim & sương mực" — đồng bộ với trang chủ ──
  // Trước đây form này là navy xanh + nhấn xanh dương kiểu sci-fi, lạc hẳn
  // tông giấy/mực-lam vàng kim của trang chủ; bấm "Lập lá số" xong có cảm giác
  // rơi vào website khác. Nhuộm lại: nền tối ngả lam chàm (không ngả xanh
  // biển), nhấn vàng kim, chữ phụ ngả lam-xám.
  const bg = isDark ? 'rgba(13,21,27,0.82)' : 'rgba(251,247,238,0.92)';
  const border = isDark ? 'rgba(226,195,121,0.2)' : 'rgba(154,123,64,0.22)';
  const labelClr = isDark ? '#A9B6BE' : '#5E564A';
  const inputBg = isDark ? 'rgba(243,236,220,0.05)' : 'rgba(255,252,244,0.85)';
  const inputBorder = isDark ? 'rgba(226,195,121,0.2)' : 'rgba(122,95,46,0.22)';
  const inputClr = isDark ? '#EDE6D6' : '#221E18';
  const focusBorder = isDark ? 'rgba(226,195,121,0.55)' : 'rgba(122,95,46,0.5)';
  const errorClr = isDark ? '#D08A74' : '#A6412E';
  const panelBg = isDark ? 'rgba(243,236,220,0.035)' : 'rgba(251,247,238,0.7)';
  const panelBorder = isDark ? 'rgba(226,195,121,0.14)' : 'rgba(122,95,46,0.18)';
  const goldText = isDark ? '#E2C379' : '#7A5F2E';
  // Tóm tắt dùng nhấn vàng kim thay vì xanh dương
  const summaryBg = isDark ? 'rgba(226,195,121,0.1)' : 'rgba(154,123,64,0.08)';
  const summaryBorder = isDark ? 'rgba(226,195,121,0.3)' : 'rgba(154,123,64,0.28)';
  const summaryClr = isDark ? 'rgba(226,195,121,0.92)' : 'rgba(122,95,46,0.9)';
  // Chữ phụ (ghi chú kinh độ, mũi tên canh giờ...) ngả lam-xám cho hợp nền
  const subtleClr = isDark ? '#93A2AB' : '#6F675A';

  const inputStyle = {
    background: inputBg,
    border: `1px solid ${inputBorder}`,
    color: inputClr,
    borderRadius: '14px',
    padding: '10px 14px',
    fontSize: '14px',
    minHeight: '44px',
    width: '100%',
    outline: 'none',
    transition: 'border-color 0.2s',
  } as React.CSSProperties;

  const errorInputStyle = { ...inputStyle, borderColor: errorClr };

  function FieldError({ msg }: { msg: string }) {
    return (
      <AnimatePresence>
        {msg && (
          <motion.p
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.18 }}
            style={{ color: errorClr, fontSize: '13px', marginTop: '4px' }}
          >
            ✕ {msg}
          </motion.p>
        )}
      </AnimatePresence>
    );
  }

  const showErr = (field: string) => touched[field] || submitAttempted;

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      style={{ background: bg, border: `1px solid ${border}`, borderRadius: '24px', padding: 'clamp(18px, 5vw, 28px)', backdropFilter: 'blur(20px)' }}
    >
      {/* 标题 */}
      <h3 style={{ color: goldText, fontSize: '15px', letterSpacing: '0.04em', textAlign: 'center', marginBottom: '20px', fontWeight: 500 }}>
        {t('form.heading')}
      </h3>

      {/* ── 进度条 ── */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px' }}>
        {steps.map((done, i) => (
          <motion.div
            key={i}
            animate={{ background: done ? (isDark ? '#E2C379' : '#B88A3C') : (isDark ? 'rgba(243,236,220,0.1)' : 'rgba(154,123,64,0.18)') }}
            transition={{ duration: 0.3 }}
            style={{ flex: 1, height: '2px', borderRadius: '2px' }}
          />
        ))}
      </div>

      {/* ── 姓名 ── */}
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', color: labelClr, marginBottom: '6px', letterSpacing: '0.05em' }}>{t('form.name.label')}</label>
        <input
          type="text"
          placeholder={t('form.name.placeholder')}
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
          style={inputStyle}
          onFocus={e => { e.target.style.borderColor = focusBorder; }}
          onBlur={e => { e.target.style.borderColor = inputBorder; }}
        />
      </div>

      {/* ── 出生日期 ── */}
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', color: labelClr, marginBottom: '6px', letterSpacing: '0.05em' }}>{t('form.date.label')}</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.25fr) minmax(0,1.15fr)', gap: '6px' }}>
          <div>
            <select
              value={form.year}
              onChange={e => { setForm({ ...form, year: e.target.value }); setTouched(t => ({ ...t, year: true })); }}
              style={showErr('year') && errors.year ? errorInputStyle : inputStyle}
              required
            >
              <option value="">{t('form.year')}</option>
              {Array.from({ length: 127 }, (_, i) => 2026 - i).map(yr => (
                <option key={yr} value={String(yr)}>{yr}</option>
              ))}
            </select>
            <FieldError msg={showErr('year') ? errors.year : ''} />
          </div>
          <div>
            <select
              value={form.month}
              onChange={e => { setForm({ ...form, month: e.target.value }); setTouched(t => ({ ...t, month: true })); }}
              style={showErr('month') && errors.month ? errorInputStyle : inputStyle}
              required
            >
              <option value="">{t('form.month')}</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(mo => (
                <option key={mo} value={String(mo)}>{t('form.monthOption', { n: mo })}</option>
              ))}
            </select>
            <FieldError msg={showErr('month') ? errors.month : ''} />
          </div>
          <div>
            <select
              value={form.day}
              onChange={e => { setForm({ ...form, day: e.target.value }); setTouched(t => ({ ...t, day: true })); }}
              style={showErr('day') && errors.day ? errorInputStyle : inputStyle}
              required
            >
              <option value="">{t('form.day')}</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map(dy => (
                <option key={dy} value={String(dy)}>{t('form.dayOption', { n: dy })}</option>
              ))}
            </select>
            <FieldError msg={showErr('day') ? errors.day : ''} />
          </div>
        </div>
      </div>

      {/* ── 出生地点 ── */}
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', color: labelClr, marginBottom: '6px', letterSpacing: '0.05em' }}>{t('form.place.label')}</label>
        {/* Tỉnh Việt Nam chỉ có một mục nên không bày ô thành phố: chọn xong
            tỉnh là xong, khỏi phải bấm thêm một ô chỉ có đúng một lựa chọn.
            Tỉnh Trung Quốc rộng hơn nhiều, mục con còn ý nghĩa nên vẫn giữ. */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: needCity ? '1fr 1fr' : '1fr',
            gap: '8px',
          }}
        >
          <select
            value={form.province}
            onChange={e => handleProvince(e.target.value)}
            style={inputStyle}
            onFocus={e => { e.target.style.borderColor = focusBorder; }}
            onBlur={e => { e.target.style.borderColor = inputBorder; }}
          >
            <option value="">{t('form.provinceUnknown')}</option>
            <optgroup label={t('form.group.vn')}>
              {VN_GROUP.map(p => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </optgroup>
            <optgroup label={t('form.group.cn')}>
              {CN_GROUP.map(p => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </optgroup>
          </select>
          {needCity && (
            <select
              value={form.city}
              onChange={e => handleCity(e.target.value)}
              style={inputStyle}
              onFocus={e => { e.target.style.borderColor = focusBorder; }}
              onBlur={e => { e.target.style.borderColor = inputBorder; }}
            >
              {cityList.map(c => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          )}
        </div>
        <AnimatePresence mode="wait">
          {form.province ? (
            <motion.p
              key="location-info"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ fontSize: '13px', color: subtleClr, marginTop: '5px' }}
            >
              {form.city || t('form.cityNone')} · {t('form.longitude')} {form.longitude.toFixed(1)}°E · {t('form.offset')} {offsetMin > 0 ? '+' : ''}{offsetMin} {t('form.minutes')}
              {utcOffset !== form.utcOffsetMinutes && <> · {t('form.oldClock', { n: utcOffset / 60 })}</>}
            </motion.p>
          ) : (
            <motion.p
              key="location-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ fontSize: '13px', color: subtleClr, marginTop: '5px' }}
            >
              {t('form.trueSolarHint')}
              {utcOffset !== form.utcOffsetMinutes && <> · {t('form.oldClock', { n: utcOffset / 60 })}</>}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* ── 出生时间 ── */}
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', color: labelClr, marginBottom: '6px', letterSpacing: '0.05em' }}>{t('form.time.label')}</label>
        <div style={{ borderRadius: '14px', padding: '12px', background: panelBg, border: `1px solid ${panelBorder}`, opacity: form.unknownTime ? 0.45 : 1, pointerEvents: form.unknownTime ? 'none' : 'auto', transition: 'opacity 0.2s' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
            <select
              value={form.clockHour}
              onChange={e => setForm({ ...form, clockHour: e.target.value })}
              style={inputStyle}
            >
              {Array.from({ length: 24 }, (_, i) => i).map(h => (
                <option key={h} value={String(h)}>{t('form.hourOption', { n: h.toString().padStart(2, '0') })}</option>
              ))}
            </select>
            <select
              value={form.clockMinute}
              onChange={e => setForm({ ...form, clockMinute: e.target.value })}
              style={inputStyle}
            >
              {Array.from({ length: 60 }, (_, i) => i).map(min => (
                <option key={min} value={String(min)}>{t('form.minuteOption', { n: min.toString().padStart(2, '0') })}</option>
              ))}
            </select>
          </div>
          {/* 真太阳时结果 */}
          <div style={{ textAlign: 'center', padding: '4px 0' }}>
            <span style={{ fontSize: '13px', color: subtleClr }}>{t('form.trueSolarArrow')}</span>
            <span style={{ fontSize: '15px', color: goldText, fontWeight: 600, letterSpacing: '0.08em' }}>
              {t('form.shichen', { x: term(SHICHEN_NAMES[branch]) })}
            </span>
            {shichenInfo && (
              <span style={{ fontSize: '13px', color: subtleClr, marginLeft: '4px' }}>
                {t('form.shichenRange', { range: shichenInfo.range })}
              </span>
            )}
          </div>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', minHeight: '36px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={form.unknownTime}
            onChange={e => setForm({ ...form, unknownTime: e.target.checked })}
            style={{ width: '18px', height: '18px', borderRadius: '4px', cursor: 'pointer', accentColor: goldText }}
          />
          <span style={{ fontSize: '13px', color: subtleClr }}>
            {t('form.unknownTime')}
          </span>
        </label>
      </div>

      {/* ── 性别 ── */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', fontSize: '13px', color: labelClr, marginBottom: '6px', letterSpacing: '0.05em' }}>{t('form.gender')}</label>
        <div style={{ display: 'flex', gap: '10px' }}>
          {(['male', 'female'] as const).map(g => {
            const active = form.gender === g;
            const isMale = g === 'male';
            // Nam = vàng kim, Nữ = chu sa (dấu triện) — hai sắc ấm cùng bảng,
            // thay cho xanh dương / hồng sen lạc tông.
            const accent = isMale
              ? (isDark ? '226,195,121' : '122,95,46')
              : (isDark ? '200,86,62' : '166,65,46');
            return (
              <motion.button
                key={g}
                type="button"
                onClick={() => setForm({ ...form, gender: g })}
                whileTap={{ scale: 0.97 }}
                style={{
                  flex: 1,
                  padding: '11px',
                  borderRadius: '14px',
                  fontSize: '13px',
                  fontWeight: 500,
                  border: `1px solid ${active ? `rgba(${accent},0.6)` : inputBorder}`,
                  background: active ? `rgba(${accent},0.08)` : inputBg,
                  color: active ? `rgba(${accent},0.95)` : labelClr,
                  transition: 'all 0.2s',
                  cursor: 'pointer',
                }}
              >
                {isMale ? t('form.male') : t('form.female')}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* ── 确认信息 Summary Chip ── */}
      <AnimatePresence>
        {showSummary && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto', marginBottom: 12 }}
            exit={{ opacity: 0, y: -8, height: 0, marginBottom: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <div style={{
              background: summaryBg,
              border: `1px solid ${summaryBorder}`,
              borderRadius: '12px',
              padding: '9px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <span style={{ fontSize: '13px', color: summaryClr }}>✓</span>
              <span style={{ fontSize: '13px', color: summaryClr, letterSpacing: '0.03em', flex: 1 }}>
                {summaryText}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 提交按钮 ── */}
      {!hideSubmit && <motion.button
        type="submit"
        disabled={loading}
        whileHover={loading ? {} : { scale: 1.01 }}
        whileTap={loading ? {} : { scale: 0.98 }}
        style={{
          width: '100%',
          padding: '14px',
          borderRadius: '16px',
          fontSize: '13px',
          fontWeight: 600,
          letterSpacing: '0.15em',
          border: 'none',
          cursor: loading ? 'not-allowed' : 'pointer',
          background: loading
            ? (isDark ? 'rgba(212,168,67,0.15)' : 'rgba(180,120,20,0.15)')
            : (isDark
              ? 'linear-gradient(135deg, rgba(180,130,40,0.9), rgba(240,200,80,0.9))'
              : 'linear-gradient(135deg, #9a6210, #c88020)'),
          color: loading ? (isDark ? 'rgba(212,168,67,0.4)' : 'rgba(120,80,10,0.4)') : (isDark ? '#08080a' : '#fff8e8'),
          boxShadow: loading ? 'none' : (isDark ? '0 4px 20px rgba(212,168,67,0.2)' : '0 4px 16px rgba(140,100,20,0.25)'),
          transition: 'all 0.2s',
        }}
      >
        {loading ? (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%' }}
            />
            {t('form.submitting')}
          </span>
        ) : t('form.submit')}
      </motion.button>}
    </motion.form>
  );
}
