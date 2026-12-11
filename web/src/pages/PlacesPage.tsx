import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { LocateFixed, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { api, type Category } from '@/api'
import { EmptyNote, FilterLinks, LabelRow, MoreButton, Note, PageHead } from '@/components/editorial'
import { PlaceRow } from '@/components/place/PlaceCard'
import { Button, ChoiceChip, LoadError, OptionGroup } from '@/components/ui'
import { getCurrentPosition } from '@/lib/geo'
import { categories, categoryList } from '@/lib/meta'
import { flattenPages } from '@/lib/pages'

type Sort = 'hot' | 'rating' | 'avoid' | 'nearby'

const sortTitle: Record<Sort, string> = { hot: '热门打卡地', rating: '高分推荐', avoid: '真实避雷榜', nearby: '附近打卡地' }

export default function PlacesPage() {
  const [params, setParams] = useSearchParams()
  const sort = (params.get('sort') as Sort) || 'hot'
  const category = params.get('category') || ''
  const q = params.get('q') || ''
  const city = params.get('city') || ''
  const [kw, setKw] = useState(q)
  const [pos, setPos] = useState<[number, number] | null>(null)
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(params)
    if (v) n.set(k, v)
    else n.delete(k)
    setParams(n, { replace: true })
  }

  const list = useInfiniteQuery({
    queryKey: ['places', sort, category, q, city],
    queryFn: ({ pageParam }) => api.places.list({ sort, category, q, city, page: pageParam, page_size: 20 }),
    initialPageParam: 1,
    getNextPageParam: (l) => (l.page * l.page_size < l.total ? l.page + 1 : undefined),
    enabled: sort !== 'nearby',
  })
  const nearby = useQuery({
    queryKey: ['places-nearby', pos],
    queryFn: () => api.places.nearby({ lng: pos![0], lat: pos![1], radius: 5000, limit: 50 }),
    enabled: sort === 'nearby' && !!pos,
  })

  const locate = async () => {
    try {
      const p = await getCurrentPosition()
      setPos(p.gcj)
      set('sort', 'nearby')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const places =
    sort === 'nearby'
      ? (nearby.data ?? []).filter((p) => !category || p.category === category)
      : flattenPages(list.data?.pages)
  const loading = sort === 'nearby' ? nearby.isLoading && !!pos : list.isLoading
  const active = sort === 'nearby' ? nearby : list
  const failed = active.isLoadingError
  const total = sort === 'nearby' ? (pos ? places.length : undefined) : list.data?.pages[0]?.total

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 md:pt-12 lg:px-8 [font-variant-numeric:lining-nums]">
      <PageHead
        eyebrow="真实评价库"
        meta={total != null ? `${total} 处` : undefined}
        title="打卡地"
        dek="来自公开旅程的真实到访记录：哪里值得专程前往，哪里容易踩坑，出发前一看便知。"
      />

      <div className="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-12 lg:items-start">
        {/* 左栏：Apple 悬浮筛选面板 */}
        <aside className="th-card min-w-0 space-y-6 p-5 lg:sticky lg:top-22 lg:col-span-4">
          <form
            role="search"
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              set('q', kw.trim())
            }}
          >
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" strokeWidth={1.75} />
              <input
                value={kw}
                onChange={(e) => setKw(e.target.value)}
                placeholder="搜索店名、景点、城市"
                aria-label="搜索打卡地"
                className="th-field h-10 w-full pr-8 pl-9.5 text-sm outline-none placeholder:text-ink-400"
              />
              {kw && (
                <button
                  type="button"
                  aria-label="清空"
                  onClick={() => {
                    setKw('')
                    if (q) set('q', '')
                  }}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-ink-400 hover:text-ink-700"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            <Button type="submit" size="md" className="px-4">
              搜索
            </Button>
          </form>

          <div>
            <p className="mb-2.5 text-xs font-semibold text-ink-500">榜单排序</p>
            <FilterLinks<Sort>
              value={sort}
              onChange={(v) => (v === 'nearby' ? locate() : set('sort', v))}
              options={[
                { value: 'hot', label: '热门' },
                { value: 'rating', label: '高分' },
                { value: 'avoid', label: '避雷榜' },
                {
                  value: 'nearby',
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <LocateFixed className="size-3.5" strokeWidth={1.6} />
                      附近
                    </span>
                  ),
                },
              ]}
            />
          </div>

          <div>
            <p className="mb-2.5 text-xs font-semibold text-ink-500">地点分类</p>
            <OptionGroup label="分类" className="flex flex-wrap gap-1.5">
              {(['', ...categoryList] as (Category | '')[]).map((c) => {
                const Icon = c ? categories[c].icon : null
                return (
                  <ChoiceChip
                    key={c || '_all'}
                    role="radio"
                    selected={category === c}
                    onClick={() => set('category', c)}
                    icon={Icon ? <Icon strokeWidth={1.6} aria-hidden /> : undefined}
                    className="h-8.5 px-3"
                  >
                    {c ? categories[c].label : '全部'}
                  </ChoiceChip>
                )
              })}
            </OptionGroup>
            {city && (
              <div className="mt-4 flex items-center gap-2 border-t border-line/70 pt-4">
                <span className="text-xs font-medium text-ink-500">当前城市：</span>
                <button
                  type="button"
                  onClick={() => set('city', '')}
                  className="th-chip is-selected h-8 gap-1.5 px-3"
                  aria-label={`取消城市筛选：${city}`}
                >
                  {city}
                  <X className="size-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>

          {sort === 'avoid' && (
            <Note tone="caution" label="避雷说明">
              避雷榜收录多人标记「踩雷」且踩雷数高于推荐数的地点。评价来自真实体验，仅供参考。
            </Note>
          )}
        </aside>

        {/* 右栏：分组卡片列表 */}
        <section className="min-w-0 lg:col-span-8" aria-label="打卡地列表">
          <LabelRow
            label={`${sortTitle[sort]}${q ? ` · 「${q}」` : ''}`}
            count={places.length > 0 ? `${places.length}${total != null && total > places.length ? ` / ${total}` : ''}` : undefined}
            className="mb-3 px-1"
          />
          {loading && (
            <div className="th-card divide-y divide-line/70 px-5 sm:px-6" aria-busy="true" aria-label="加载中">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 py-4.5">
                  <div className="size-7 animate-pulse rounded-full bg-ink-100" />
                  <div className="size-14 animate-pulse rounded-2xl bg-ink-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/5 animate-pulse rounded-md bg-ink-100" />
                    <div className="h-3 w-3/5 animate-pulse rounded-md bg-ink-100" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {!loading && failed && <LoadError error={active.error} onRetry={() => active.refetch()} />}
          {!loading && !failed && places.length === 0 && (
            <EmptyNote
              title={sort === 'nearby' && !pos ? '需要获取你的位置' : '暂时没有匹配的打卡地'}
              desc={sort === 'nearby' && !pos ? '授权浏览器定位后，即可查看附近旅行者打卡过的地方。' : '公开旅程中的打卡点会自动汇总到这里。'}
              action={
                sort === 'nearby' &&
                !pos && (
                  <Button variant="primary" icon={<LocateFixed className="size-4" />} onClick={locate}>
                    获取当前位置
                  </Button>
                )
              }
            />
          )}
          {places.length > 0 && (
            <ol className="th-card divide-y divide-line/70 px-4 sm:px-6">
              {places.map((p, i) => (
                <li key={p.id} className="animate-slide-up [animation-fill-mode:both]" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                  <PlaceRow place={p} rank={sort !== 'nearby' && !q ? i + 1 : undefined} />
                </li>
              ))}
            </ol>
          )}
          {sort !== 'nearby' && list.hasNextPage && <MoreButton loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()} />}
        </section>
      </div>
    </div>
  )
}
