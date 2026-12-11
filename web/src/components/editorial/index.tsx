// 版式积木：现代简洁的 Apple 风格区块头、页头、分段筛选、提示卡片、邮戳徽章与滚动淡入
// 样式全部取自主题令牌，兼容液态玻璃（默认）及原有五套经典主题
import { useEffect, useId, useRef, useState, type CSSProperties, type ElementType, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { GlassLens } from '@/components/liquid-glass'
import { buttonClass, selectedClass } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useTheme } from '@/theme'

/* ---------------- 标签行：清爽克制的小标题栏 + 计数胶囊 + 右侧操作 ---------------- */
export function LabelRow({
  label,
  count,
  extra,
  className,
  id,
}: {
  label: ReactNode
  count?: ReactNode
  extra?: ReactNode
  className?: string
  id?: string
}) {
  return (
    <div className={cn('flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-1.5', className)}>
      <div id={id} className="flex min-w-0 items-center gap-2">
        <span className="eyebrow !text-brand-600">{label}</span>
        {count != null && count !== '' && (
          <span className="font-num inline-flex items-center rounded-full bg-ink-100/90 px-2 py-0.5 text-[11.5px] leading-none text-ink-500">
            {count}
          </span>
        )}
      </div>
      {extra}
    </div>
  )
}

/* ---------------- 页头：紧凑平衡的 Apple 现代页头（消除左右大跨度割裂空白） ---------------- */
export function PageHead({
  eyebrow,
  title,
  dek,
  actions,
  meta,
  className,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  dek?: ReactNode
  actions?: ReactNode
  meta?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('animate-slide-up', className)}>
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 max-w-2xl">
          {(eyebrow || meta) && (
            <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
              {eyebrow && <span className="eyebrow !text-brand-600">{eyebrow}</span>}
              {meta && (
                <span className="font-num inline-flex items-center rounded-full bg-ink-100/90 px-2.5 py-0.5 text-xs text-ink-500">
                  {meta}
                </span>
              )}
            </div>
          )}
          <h1 className="text-display-lg tracking-tight text-ink-900 [font-variant-numeric:lining-nums]">{title}</h1>
          {dek && <p className="mt-2.5 max-w-xl text-[14.5px] leading-relaxed text-pretty text-ink-500">{dek}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </header>
  )
}

/* ---------------- 区块头：眉标 + 标题左对齐，右侧操作同行底部对齐，紧凑自然 ---------------- */
export function SectionHead({
  eyebrow,
  count,
  title,
  extra,
  className,
  titleClassName,
  id,
}: {
  eyebrow?: ReactNode
  count?: ReactNode
  title?: ReactNode
  extra?: ReactNode
  className?: string
  titleClassName?: string
  id?: string
}) {
  if (!title) {
    return <LabelRow id={id} label={eyebrow} count={count} extra={extra} className={className} />
  }
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-3', className)}>
      <div className="min-w-0">
        {(eyebrow || count != null) && (
          <div className="mb-1.5 flex items-center gap-2">
            {eyebrow && <span className="eyebrow !text-brand-600">{eyebrow}</span>}
            {count != null && count !== '' && (
              <span className="font-num inline-flex items-center rounded-full bg-ink-100/90 px-2 py-0.5 text-[11.5px] leading-none text-ink-500">
                {count}
              </span>
            )}
          </div>
        )}
        <h2 id={id} className={cn("text-display-md tracking-tight text-ink-900 [font-feature-settings:'halt'] [font-variant-numeric:lining-nums]", titleClassName)}>
          {title}
        </h2>
      </div>
      {extra && <div className="flex shrink-0 items-center gap-2">{extra}</div>}
    </div>
  )
}

function radioArrowKeys(e: KeyboardEvent<HTMLElement>) {
  if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled)')]
  const i = items.indexOf(document.activeElement as HTMLElement)
  if (i < 0 || !items.length) return
  e.preventDefault()
  const n = items.length
  const next =
    e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + n) % n
  items[next].focus()
  items[next].click()
}

/*
 * 筛选组：在液态玻璃主题下自动升级为带真实 WebGL2 光学透镜的胶囊分段器（同高 36px）；
 * 原有五套主题继续保留各自的 selectedClass('filter') 样式语言。
 */
export function FilterLinks<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode }[]
  label?: string
  /** @deprecated 保留以兼容旧的调用 */
  separator?: boolean
  className?: string
}) {
  const isGlass = useTheme().theme === 'glass'

  if (isGlass) {
    return (
      <div className={cn('inline-flex max-w-full flex-wrap items-center gap-2.5', className)}>
        {label && (
          <span aria-hidden className="eyebrow text-ink-400">
            {label}
          </span>
        )}
        <div
          role="radiogroup"
          aria-label={label}
          data-glass-host=""
          onKeyDown={radioArrowKeys}
          className="th-seg flex-wrap gap-0.5 p-1"
        >
          <GlassLens value={value} />
          {options.map((o) => {
            const active = o.value === value
            return (
              <button
                key={o.value || '_all'}
                type="button"
                role="radio"
                aria-checked={active}
                data-lens-managed=""
                onClick={() => onChange(o.value)}
                className="th-seg-item inline-flex h-8 items-center px-3.5 text-[13px] font-medium whitespace-nowrap"
              >
                {active && (
                  <span
                    aria-hidden
                    data-glass-highlight=""
                    className="pointer-events-none absolute inset-0 rounded-full bg-[var(--seg-on-bg)] shadow-xs ring-1 ring-black/[0.04] transition-opacity duration-150 dark:ring-white/12 [[data-glass-moving]_&]:opacity-0"
                  />
                )}
                <span className="relative z-20 [[data-glass-traveling]_&]:text-ink-500">{o.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap items-center gap-x-1 gap-y-1 text-[13.5px]', className)}>
      {label && (
        <span aria-hidden className="eyebrow mr-2">
          {label}
        </span>
      )}
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value || '_all'}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={selectedClass(active, 'filter', 'inline-flex h-9 items-center px-3 whitespace-nowrap')}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/* ---------------- 空状态：干净圆润的留白卡片 ---------------- */
export function EmptyNote({
  title,
  desc,
  action,
  className,
}: {
  title: ReactNode
  desc?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('th-card animate-fade-in flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <p className="text-display-md text-ink-900 [font-feature-settings:'halt'] [font-variant-numeric:lining-nums]">{title}</p>
      {desc && <p className="caption mt-2.5 max-w-md text-[14px] leading-relaxed text-pretty">{desc}</p>}
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-4">{action}</div>}
    </div>
  )
}

/** Apple 风格的轻量操作链接（蓝字 + 细腻右箭头，手机 40px 触控高） */
export function TextLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex min-h-9 items-center gap-1 text-[13.5px] font-medium text-brand-600 transition-colors hover:text-brand-700',
        className,
      )}
    >
      {children}
      <ChevronRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2} />
    </Link>
  )
}

/* ---------------- 注记：柔和圆角提示卡 ---------------- */
const noteTone = {
  ink: 'border-line bg-ink-100/55 text-ink-600',
  caution: 'border-red-500/25 bg-red-50/75 text-ink-700',
  amber: 'border-amber-500/25 bg-amber-50/75 text-ink-700',
}
export function Note({
  tone = 'ink',
  label,
  children,
  className,
}: {
  tone?: keyof typeof noteTone
  label?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('rounded-2xl border px-4 py-3 text-[13.5px] leading-relaxed', noteTone[tone], className)}>
      {label && (
        <span className={cn('eyebrow mr-2', tone === 'caution' ? '!text-red-600' : tone === 'amber' ? '!text-amber-600' : '!text-ink-700')}>
          {label}
        </span>
      )}
      {children}
    </div>
  )
}

/* ---------------- 细线邮戳（保留供手帐/足迹印章使用） ---------------- */
export function Postmark({
  value,
  unit,
  ring,
  ringClassName,
  className,
  waves,
}: {
  value: string
  unit: string
  ring: string
  ringClassName?: string
  className?: string
  waves?: boolean
}) {
  const id = `pm${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const r = 36.5
  const circ = 2 * Math.PI * r
  return (
    <svg
      viewBox={waves ? '-62 0 162 100' : '0 0 100 100'}
      className={className}
      aria-hidden
      fill="none"
      stroke="currentColor"
    >
      <defs>
        <path id={id} d={`M ${50 - r} 50 a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0`} />
      </defs>
      {waves &&
        [34, 44, 54, 64].map((y) => (
          <path key={y} d={`M -60 ${y} q 7.5 -5 15 0 t 15 0 t 15 0 t 15 0`} strokeWidth={0.6} strokeLinecap="round" />
        ))}
      <circle cx={50} cy={50} r={47} strokeWidth={0.7} />
      <circle cx={50} cy={50} r={31} strokeWidth={0.5} />
      <text
        className={ringClassName}
        fill="currentColor"
        stroke="none"
        fontFamily="var(--font-sans)"
        fontSize={5.6}
        fontWeight={500}
        letterSpacing={0.6}
        style={{ textTransform: 'uppercase' }}
      >
        <textPath href={`#${id}`} textLength={circ - 5} lengthAdjust="spacing">
          {ring}
        </textPath>
      </text>
      <text
        x={50}
        y={55}
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontFamily="var(--font-num)"
        fontSize={value.length > 3 ? 17 : 23}
        fontWeight={300}
        style={{ fontVariantNumeric: 'lining-nums' }}
      >
        {value}
      </text>
      <line x1={40} x2={60} y1={61.5} y2={61.5} strokeWidth={0.4} />
      <text x={50} y={70} textAnchor="middle" fill="currentColor" stroke="none" fontFamily="var(--font-sans)" fontSize={5} letterSpacing={1.4}>
        {unit}
      </text>
    </svg>
  )
}

/* ---------------- 滚动淡入 ---------------- */
export function Reveal({
  as: Tag = 'div',
  delay = 0,
  className,
  children,
  ...rest
}: {
  as?: ElementType
  delay?: number
  className?: string
  children?: ReactNode
  id?: string
  'aria-labelledby'?: string
  'aria-label'?: string
}) {
  const ref = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShown(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -6% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const style: CSSProperties | undefined = delay ? { transitionDelay: `${delay}ms` } : undefined
  return (
    <Tag
      ref={ref}
      style={style}
      data-shown={shown || undefined}
      className={cn(
        'translate-y-4 opacity-0 transition-[opacity,translate] duration-700 ease-out-expo data-[shown]:translate-y-0 data-[shown]:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none',
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  )
}

const ETHNIC = '(?:藏|彝|白|傣|苗|侗|土家|布依|壮|哈尼|景颇|傈僳|朝鲜|回|蒙古|哈萨克|柯尔克孜|羌|黎|瑶|畲|纳西|怒|独龙)族?'
const PREFECTURE = new RegExp(`^(.+?)(?:${ETHNIC})+自治[州县]$`)

/** 城市名的短写：杭州市 → 杭州，大理白族自治州 → 大理 */
export function cityShort(name: string) {
  const m = name.match(PREFECTURE)
  if (m && m[1].length >= 2) return m[1]
  const s = name.replace(/(特别行政区|地区|市|县|盟)$/, '')
  return s.length >= 2 ? s : name
}

/** 两位序号：1 → 01 */
export const pad2 = (n: number) => String(n).padStart(2, '0')

/** 列表底部「加载更多」：干净居中的胶囊按钮 */
export function MoreButton({
  onClick,
  loading,
  children = '加载更多',
  className,
}: {
  onClick: () => void
  loading?: boolean
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex justify-center pt-10', className)}>
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className={buttonClass({ variant: 'outline', className: 'px-7' })}
      >
        {loading ? '加载中…' : children}
      </button>
    </div>
  )
}
