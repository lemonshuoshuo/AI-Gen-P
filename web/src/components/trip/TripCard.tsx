import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Compass, Heart, Link2, Lock, MapPin, MessageCircle, Sparkles } from 'lucide-react'
import type { TripCard as Trip } from '@/api/types'
import { cityShort } from '@/components/editorial'
import { Avatar } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dayjs, fmtCount, fmtDate } from '@/lib/format'
import { phases, tripStatuses } from '@/lib/meta'

/** 里程的短写法：0.9 / 12 / 1,280 */
export function kmShort(km: number) {
  if (km < 10) return km.toFixed(1)
  if (km < 100) return String(Math.round(km))
  return Math.round(km).toLocaleString()
}

type CoverTrip = Pick<Trip, 'id' | 'cover_url' | 'cover_thumb_url' | 'title' | 'cities'> &
  Partial<Pick<Trip, 'days' | 'distance_km' | 'start_date' | 'created_at'>>

/**
 * 没有照片时的现代极简封面：柔和渐变光晕 + 清晰横向地名/标题排版（取代原先参差不齐的竖排旋转文字）
 */
function TypeCover({ trip, className }: { trip: CoverTrip; className?: string; landscape?: boolean }) {
  const cities = (trip.cities ?? []).map(cityShort)
  const lead = cities[0]
  const rest = cities.slice(1, 4)
  const days = trip.days ?? 0
  const km = trip.distance_km ?? 0
  const date = trip.start_date || trip.created_at
  const meta = [
    days > 0 && `${days} 天`,
    km > 0 && `${kmShort(km)} km`,
    date && dayjs(date).format('YYYY.MM'),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div
      role="img"
      aria-label={trip.title}
      className={cn(
        '@container relative flex size-full flex-col justify-between overflow-hidden bg-brand-50 p-5 text-ink-900 select-none [font-variant-numeric:lining-nums]',
        className,
      )}
      style={{
        backgroundImage:
          'radial-gradient(90% 80% at 12% 10%, color-mix(in oklab, var(--color-brand-400) 18%, transparent), transparent 70%), radial-gradient(80% 70% at 90% 92%, color-mix(in oklab, var(--color-sky-400) 16%, transparent), transparent 70%)',
      }}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--grain-image)] opacity-[var(--grain-opacity,0)]" />
      <Compass
        aria-hidden
        className="pointer-events-none absolute -right-4 -bottom-4 size-28 text-brand-500/12 transition-transform duration-700 group-hover:scale-105 group-hover:rotate-6"
        strokeWidth={1.1}
      />

      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-surface/75 px-2.5 py-1 text-[11px] font-medium text-brand-700 ring-1 ring-brand-500/15 backdrop-blur-md">
          <MapPin className="size-3" strokeWidth={1.8} />
          {lead ? '路线手记' : '旅行记录'}
        </span>
        {meta && <span className="font-num text-[11.5px] font-medium text-ink-500 @max-[14rem]:hidden">{meta}</span>}
      </div>

      <div className="relative mt-auto pt-4">
        {lead ? (
          <>
            <div className="font-display truncate text-[clamp(1.45rem,11cqw,2.15rem)] leading-tight font-semibold tracking-tight text-brand-800">
              {lead}
            </div>
            {rest.length > 0 && (
              <p className="mt-1 truncate text-xs font-medium text-ink-500">
                途经 {rest.join(' · ')}
                {cities.length > 4 ? ' 等' : ''}
              </p>
            )}
          </>
        ) : (
          <div className="font-display line-clamp-2 text-[clamp(1.15rem,8.5cqw,1.55rem)] leading-snug font-semibold tracking-tight text-brand-800">
            {trip.title}
          </div>
        )}
      </div>
    </div>
  )
}

/** 默认用缩略图（列表卡片）；full 用原图（横幅）。没有照片时展示现代渐变文字封面 */
export function TripCover({
  trip,
  className,
  full,
  landscape,
}: {
  trip: CoverTrip
  className?: string
  full?: boolean
  landscape?: boolean
}) {
  if (trip.cover_url)
    return (
      <img
        src={full ? trip.cover_url : trip.cover_thumb_url || trip.cover_url}
        alt={trip.title}
        loading="lazy"
        decoding="async"
        className={cn('size-full object-cover', className)}
      />
    )
  return <TypeCover trip={trip} className={className} landscape={landscape} />
}

/** 封面左上角状态胶囊：通透毛玻璃深色徽章 */
function CoverTag({ children, mark, compact }: { children: ReactNode; mark?: ReactNode; compact?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-full bg-black/50 px-2.5 text-[11px] leading-none font-medium text-white/95 shadow-xs ring-1 ring-white/18 backdrop-blur-md ring-inset',
        compact && '@max-[15rem]:w-6 @max-[15rem]:justify-center @max-[15rem]:px-0',
      )}
      title={compact && typeof children === 'string' ? children : undefined}
    >
      {mark}
      <span className={cn(compact && '@max-[15rem]:sr-only')}>{children}</span>
    </span>
  )
}

const dot = (cls: string) => <span aria-hidden className={cn('size-[5px] shrink-0 rounded-full', cls)} />

export function TripCard({
  trip,
  showAuthor = true,
  className,
  coverClassName = 'aspect-[16/10]',
  landscape = true,
}: {
  trip: Trip
  showAuthor?: boolean
  className?: string
  coverClassName?: string
  landscape?: boolean
}) {
  const phase = phases[trip.phase] ?? phases.finished
  const cities = trip.cities ?? []
  const where = cities.length
    ? `${cities.slice(0, 3).map(cityShort).join(' · ')}${cities.length > 3 ? ` 等${cities.length}城` : ''}`
    : '目的地待定'
  const km = trip.distance_km
  const metrics = [
    !showAuthor && (trip.start_date ? fmtDate(trip.start_date) : `${trip.visited_count || trip.waypoint_count} 个打卡点`),
    trip.days > 0 && `${trip.days} 天`,
    km > 0 && `${kmShort(km)} km`,
  ].filter(Boolean)

  return (
    <Link
      to={`/trips/${trip.id}`}
      className={cn(
        'th-card group flex h-full min-w-0 flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-float focus-visible:outline-offset-4',
        className,
      )}
    >
      <div className={cn('@container relative overflow-hidden bg-surface-2', coverClassName)}>
        <div className="size-full transition-transform duration-700 ease-out group-hover:scale-[1.04]">
          <TripCover trip={trip} landscape={landscape} />
        </div>
        <div className="absolute top-3 left-3 flex max-w-[85%] flex-wrap gap-1.5">
          {trip.status === 'pending' && <CoverTag mark={dot('bg-amber-400')}>{tripStatuses.pending.label}</CoverTag>}
          {trip.status === 'hidden' && <CoverTag mark={dot('bg-red-400')}>{tripStatuses.hidden.label}</CoverTag>}
          {trip.featured && (
            <CoverTag mark={<Sparkles className="size-2.5 text-amber-300" strokeWidth={2} />}>精选</CoverTag>
          )}
          {trip.phase !== 'finished' && (
            <CoverTag mark={dot(trip.phase === 'ongoing' ? 'bg-emerald-400' : 'border border-white/75 bg-transparent')}>
              {phase.label}
            </CoverTag>
          )}
          {trip.together && <CoverTag mark={dot('bg-pink-400')}>我们一起</CoverTag>}
          {trip.visibility !== 'public' && (
            <CoverTag
              compact
              mark={
                trip.visibility === 'private' ? <Lock className="size-2.5" strokeWidth={1.75} /> : <Link2 className="size-2.5" strokeWidth={1.75} />
              }
            >
              {trip.visibility === 'private' ? '私密' : '链接可见'}
            </CoverTag>
          )}
        </div>
      </div>

      <div className="@container flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
            <MapPin className="size-3.5 shrink-0 text-brand-500" strokeWidth={1.8} />
            <span className="truncate">{where}</span>
            {metrics.length > 0 && (
              <>
                <span aria-hidden className="text-ink-300">·</span>
                <span className="shrink-0 font-num">{metrics.join(' · ')}</span>
              </>
            )}
          </div>
          <h3 className="font-display mt-2 line-clamp-2 text-[length:var(--text-card)] leading-snug text-ink-900 transition-colors group-hover:text-brand-600 [font-variant-numeric:lining-nums]">
            {trip.title}
          </h3>
          {trip.summary && <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-500">{trip.summary}</p>}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line/60 pt-3 text-xs text-ink-500">
          {showAuthor ? (
            <span className="inline-flex min-w-0 items-center gap-2">
              <Avatar user={trip.author} size={22} />
              <span className="truncate font-medium text-ink-700">{trip.author.nickname || trip.author.username}</span>
            </span>
          ) : (
            <span className="truncate text-ink-400">{trip.provinces?.slice(0, 2).join(' · ') || phase.label}</span>
          )}
          <span className="font-num ml-auto flex shrink-0 items-center gap-3 text-[12.5px] text-ink-400">
            <span className="inline-flex items-center gap-1" title="喜欢">
              <Heart className="size-3.5" strokeWidth={1.6} />
              {fmtCount(trip.like_count)}
            </span>
            {trip.comment_count > 0 && (
              <span className="inline-flex items-center gap-1" title="评论">
                <MessageCircle className="size-3.5" strokeWidth={1.6} />
                {fmtCount(trip.comment_count)}
              </span>
            )}
          </span>
        </div>
      </div>
    </Link>
  )
}

// 整齐对称的现代响应式栅格（移除原先导致中间列错位下沉的 translate-y-28）
const gridCls = {
  grid: 'grid grid-cols-1 gap-5 @lg:grid-cols-2 @3xl:grid-cols-3 @6xl:grid-cols-4 @3xl:gap-6',
  journal: 'grid grid-cols-1 gap-6 @lg:grid-cols-2 @4xl:grid-cols-3',
}

export function TripGrid({ trips, showAuthor, layout = 'grid' }: { trips: Trip[]; showAuthor?: boolean; layout?: keyof typeof gridCls }) {
  return (
    <div className="@container">
      <div className={gridCls[layout]}>
        {trips.map((t, i) => (
          <div
            key={t.id}
            className="animate-slide-up h-full [animation-fill-mode:both]"
            style={{ animationDelay: `${Math.min(i % 12, 8) * 55}ms` }}
          >
            <TripCard trip={t} showAuthor={showAuthor} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function TripGridSkeleton({ n = 6, layout = 'grid' }: { n?: number; layout?: keyof typeof gridCls }) {
  return (
    <div className="@container" aria-busy="true" aria-label="加载中">
      <div className={gridCls[layout]}>
        {Array.from({ length: n }).map((_, i) => (
          <div key={i} className="th-card overflow-hidden">
            <div className="aspect-[16/10] animate-pulse bg-surface-2" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-1/3 animate-pulse rounded-full bg-ink-100" />
              <div className="h-5 w-4/5 animate-pulse rounded-lg bg-ink-100" />
              <div className="h-3 w-3/5 animate-pulse rounded-full bg-ink-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
