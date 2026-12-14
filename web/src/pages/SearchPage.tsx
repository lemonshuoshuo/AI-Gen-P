import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { ChevronRight, Search, X } from 'lucide-react'
import { api } from '@/api'
import { EmptyNote, LabelRow, MoreButton, SectionHead, TextLink } from '@/components/editorial'
import { PlaceRow } from '@/components/place/PlaceCard'
import { TripGrid, TripGridSkeleton } from '@/components/trip/TripCard'
import { Button, LoadError } from '@/components/ui'
import { flattenPages } from '@/lib/pages'

const suggestions = ['杭州', '美食', '情侣', '自驾', '徒步', '古镇', '海边']

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const tag = params.get('tag') ?? ''
  const [kw, setKw] = useState(q)
  useEffect(() => setKw(q), [q])
  const has = !!(q || tag)

  const trips = useInfiniteQuery({
    queryKey: ['search-trips', q, tag],
    queryFn: ({ pageParam }) => api.trips.list({ q, tag, tab: 'hot', page: pageParam, page_size: 20 }),
    initialPageParam: 1,
    getNextPageParam: (l) => (l.page * l.page_size < l.total ? l.page + 1 : undefined),
    enabled: has,
  })
  const places = useQuery({
    queryKey: ['search-places', q],
    queryFn: () => api.places.list({ q, sort: 'hot', page_size: 6 }),
    enabled: !!q,
  })
  const items = flattenPages(trips.data?.pages)
  const tripTotal = trips.data?.pages[0]?.total
  const placeTotal = q ? (places.data?.total ?? 0) : 0
  const subject = tag ? `#${tag}` : `「${q}」`

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 md:pt-12 lg:px-8 [font-variant-numeric:lining-nums]">
      {/* Spotlight 风格搜索卡 */}
      <div className="th-card animate-slide-up mx-auto max-w-3xl p-4 sm:p-6">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            if (kw.trim()) setParams({ q: kw.trim() })
          }}
          className="flex items-center gap-2.5"
        >
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" strokeWidth={1.75} />
            <input
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder="搜索目的地、旅程标题、标签或打卡地…"
              aria-label="搜索旅程、城市、标签、打卡地"
              className="th-field h-12 w-full !rounded-full pr-10 pl-11.5 text-base outline-none placeholder:text-ink-400"
              autoFocus
            />
            {kw && (
              <button
                type="button"
                aria-label="清空"
                onClick={() => {
                  setKw('')
                  if (has) setParams({})
                }}
                className="absolute top-1/2 right-3.5 -translate-y-1/2 rounded-full p-1 text-ink-400 hover:bg-ink-900/[0.06] hover:text-ink-800"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Button type="submit" size="lg" className="px-6">
            搜索
          </Button>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-ink-500">
          <span>
            {tag && (
              <>
                标签 <span className="font-semibold text-brand-600">#{tag}</span>
                {tripTotal != null && ' · '}
              </>
            )}
            {has ? (
              tripTotal != null && (
                <>
                  找到 <span className="font-num font-semibold text-ink-900">{tripTotal}</span> 段旅程
                  {placeTotal > 0 && (
                    <>
                      {' · '}
                      <span className="font-num font-semibold text-ink-900">{placeTotal}</span> 处打卡地
                    </>
                  )}
                </>
              )
            ) : (
              '支持按城市、路线关键字、标签与具体店名搜索'
            )}
          </span>
        </div>
      </div>

      {!has ? (
        <div className="mx-auto mt-10 max-w-4xl space-y-10">
          <section aria-labelledby="suggest-title">
            <LabelRow id="suggest-title" label="热门搜索词" className="mb-3 px-1" />
            <ul className="flex flex-wrap gap-2">
              {suggestions.map((w) => (
                <li key={w}>
                  <Link to={`/search?q=${encodeURIComponent(w)}`} className="th-chip h-9 px-4 text-[13.5px]">
                    <Search className="size-3.5" strokeWidth={1.6} aria-hidden />
                    {w}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="places-entry-title">
            <LabelRow id="places-entry-title" label="逛逛打卡地榜单" extra={<TextLink to="/places">全部打卡地</TextLink>} className="mb-3 px-1" />
            <div className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  ['hot', '热门打卡地', '大家去得最多的地方'],
                  ['rating', '高分推荐榜', '口碑评分最高的地方'],
                  ['avoid', '真实避雷榜', '多人踩雷，出发前先避坑'],
                ] as const
              ).map(([sort, title, desc]) => (
                <Link
                  key={sort}
                  to={`/places?sort=${sort}`}
                  className="th-card group flex items-center justify-between gap-3 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-float"
                >
                  <span className="min-w-0">
                    <span className="font-display block text-[length:var(--text-card)] leading-snug text-ink-900">{title}</span>
                    <span className="caption mt-1 block text-xs">{desc}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-900" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="mt-12 space-y-14">
          {!!places.data?.items.length && (
            <section aria-labelledby="places-title">
              <SectionHead
                id="places-title"
                eyebrow="相关打卡地"
                count={places.data.total}
                title={`${subject}相关的打卡地`}
                extra={<TextLink to={`/places?q=${encodeURIComponent(q)}`}>查看全部</TextLink>}
              />
              <ul className="th-card mt-5 grid divide-y divide-line/70 px-4 sm:px-6 lg:grid-cols-2 lg:gap-x-8 lg:[&>*:nth-child(2)]:border-t-0">
                {places.data.items.map((p) => (
                  <li key={p.id}>
                    <PlaceRow place={p} variant="compact" />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="trips-title">
            <SectionHead
              id="trips-title"
              eyebrow="相关旅程"
              count={tripTotal}
              title={tripTotal ? `${subject}相关的旅程` : undefined}
            />
            <div className="mt-6">
              {trips.isLoading ? (
                <TripGridSkeleton n={6} />
              ) : trips.isLoadingError ? (
                <LoadError error={trips.error} onRetry={() => trips.refetch()} />
              ) : items.length === 0 ? (
                <EmptyNote
                  title="没有找到匹配的旅程"
                  desc="换个关键词试试，或者前往打卡地库查看相关地点。"
                  action={<TextLink to={q ? `/places?q=${encodeURIComponent(q)}` : '/places'}>去打卡地看看</TextLink>}
                />
              ) : (
                <TripGrid trips={items} />
              )}
              {trips.hasNextPage && <MoreButton loading={trips.isFetchingNextPage} onClick={() => trips.fetchNextPage()} />}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
