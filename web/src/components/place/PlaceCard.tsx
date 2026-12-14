import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { isAvoided } from '@/api'
import type { Place } from '@/api/types'
import { cn } from '@/lib/cn'
import { formatDistance } from '@/lib/geo'
import { categoryOf, verdicts } from '@/lib/meta'

export function recommendRate(p: Pick<Place, 'recommend_count' | 'neutral_count' | 'avoid_count'>) {
  const total = p.recommend_count + p.neutral_count + p.avoid_count
  return total ? Math.round((p.recommend_count / total) * 100) : null
}

/** 推荐 / 一般 / 踩雷 的比例细条 */
export function VerdictBar({
  place,
  className,
}: {
  place: Pick<Place, 'recommend_count' | 'neutral_count' | 'avoid_count'>
  className?: string
}) {
  const total = place.recommend_count + place.neutral_count + place.avoid_count
  if (!total) return null
  const parts = [
    { n: place.recommend_count, c: verdicts.recommend.css },
    { n: place.neutral_count, c: verdicts.neutral.css },
    { n: place.avoid_count, c: verdicts.avoid.css },
  ].filter((p) => p.n > 0)
  return (
    <div
      className={cn('flex h-1 gap-px overflow-hidden rounded-full bg-ink-100', className)}
      role="img"
      aria-label={`推荐 ${place.recommend_count}，一般 ${place.neutral_count}，踩雷 ${place.avoid_count}`}
    >
      {parts.map((p, i) => (
        <div key={i} style={{ width: `${(p.n / total) * 100}%`, background: p.c }} />
      ))}
    </div>
  )
}

function PlaceThumb({ place, className }: { place: Place; className?: string }) {
  const cat = categoryOf(place.category)
  const Icon = cat.icon
  if (!place.cover_url) {
    return (
      <div className={cn('flex shrink-0 items-center justify-center rounded-2xl bg-ink-100/80 text-ink-500', className)}>
        <Icon className="size-5" strokeWidth={1.6} />
      </div>
    )
  }
  return (
    <div className={cn('relative shrink-0 overflow-hidden rounded-2xl bg-surface-2', className)}>
      <img
        src={place.cover_thumb_url || place.cover_url}
        alt=""
        loading="lazy"
        decoding="async"
        className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
      />
    </div>
  )
}

function placeMeta(place: Place) {
  return [categoryOf(place.category).label, place.district || place.city].filter(Boolean).join(' · ')
}

function RankBadge({ rank, danger }: { rank: number; danger?: boolean }) {
  const top = rank <= 3
  return (
    <span
      className={cn(
        'font-num inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
        top
          ? danger
            ? 'bg-red-500/12 text-red-600 ring-1 ring-red-500/20'
            : 'bg-brand-fill/12 text-brand-600 ring-1 ring-brand-500/20'
          : 'bg-ink-100/80 text-ink-500',
      )}
    >
      {rank}
    </span>
  )
}

/**
 * 打卡地列表行：Apple 风格垂直居中对齐、圆润序号徽章与清晰的信息层级
 */
export function PlaceRow({
  place,
  rank,
  variant = 'row',
}: {
  place: Place
  rank?: number
  variant?: 'row' | 'compact' | 'avoid'
}) {
  const rate = recommendRate(place)
  const avoid = isAvoided(place)

  if (variant !== 'row')
    return (
      <Link to={`/places/${place.id}`} className="group flex items-center gap-3.5 py-3.5 transition-colors">
        {rank != null && <RankBadge rank={rank} danger={variant === 'avoid'} />}
        <PlaceThumb place={place} className="size-11 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="font-display block truncate text-[15px] leading-snug text-ink-900 transition-colors group-hover:text-brand-600">
            {place.name}
          </span>
          <span className="mt-0.5 block truncate text-xs text-ink-500">{placeMeta(place)}</span>
        </span>
        {variant === 'avoid' ? (
          <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-1 text-right text-xs font-semibold text-red-600">
            <span className="font-num">{place.avoid_count}</span> 人踩雷
          </span>
        ) : (
          <span className="shrink-0 text-right">
            <span className="font-num block text-sm font-semibold text-ink-900">{place.checkin_count}</span>
            <span className="block text-[11px] text-ink-400">人打卡</span>
          </span>
        )}
      </Link>
    )

  return (
    <Link to={`/places/${place.id}`} className="group flex items-center gap-3.5 py-4 sm:gap-4 sm:py-4.5">
      {rank != null && <RankBadge rank={rank} danger={avoid} />}
      <PlaceThumb place={place} className="size-14 sm:size-16" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="font-display truncate text-[length:var(--text-card)] leading-snug text-ink-900 transition-colors group-hover:text-brand-600 [font-variant-numeric:lining-nums]">
            {place.name}
          </h3>
          {avoid && (
            <span className="shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
              {verdicts.avoid.mark} 慎去
            </span>
          )}
        </div>
        <p className="mt-1 truncate text-xs font-medium text-ink-600">{placeMeta(place)}</p>
        <p className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-ink-400">
          <span className="whitespace-nowrap">
            <span className="font-num text-ink-600">{place.checkin_count}</span> 人打卡
          </span>
          {place.avg_cost > 0 && (
            <span className="whitespace-nowrap">
              人均 <span className="font-num text-ink-600">¥{Math.round(place.avg_cost)}</span>
            </span>
          )}
          {place.rating_count > 0 && (
            <span className="whitespace-nowrap">
              <span className="font-num text-ink-600">{place.rating_avg.toFixed(1)}</span> 分
            </span>
          )}
          {place.avoid_count > 0 && (
            <span className={cn('whitespace-nowrap', avoid && 'font-medium text-red-600')}>
              {verdicts.avoid.mark} <span className="font-num">{place.avoid_count}</span> 踩雷
            </span>
          )}
          {place.distance_m != null && <span className="whitespace-nowrap">{formatDistance(place.distance_m)}</span>}
        </p>
      </div>
      <div className="w-16 shrink-0 text-right sm:w-20">
        {rate != null ? (
          <>
            <div className="font-num text-lg leading-none font-semibold text-ink-900">
              {rate}
              <span className="ml-0.5 text-xs font-normal text-ink-500">%</span>
            </div>
            <div className="mt-1 text-[11px] text-ink-400">推荐率</div>
            <VerdictBar place={place} className="mt-2" />
          </>
        ) : (
          <div className="text-xs text-ink-400">暂无评价</div>
        )}
      </div>
      <ChevronRight
        className="hidden size-4 shrink-0 text-ink-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-ink-700 sm:block"
        strokeWidth={1.8}
      />
    </Link>
  )
}
