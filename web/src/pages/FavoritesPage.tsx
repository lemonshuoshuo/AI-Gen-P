import { useInfiniteQuery } from '@tanstack/react-query'
import { api } from '@/api'
import { EmptyNote, MoreButton, PageHead, TextLink } from '@/components/editorial'
import { TripGrid, TripGridSkeleton } from '@/components/trip/TripCard'
import { LoadError } from '@/components/ui'
import { flattenPages } from '@/lib/pages'

export default function FavoritesPage() {
  const q = useInfiniteQuery({
    queryKey: ['my-favorites'],
    queryFn: ({ pageParam }) => api.me.favorites({ page: pageParam, page_size: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.page_size < last.total ? last.page + 1 : undefined),
  })
  const trips = flattenPages(q.data?.pages)
  const total = q.data?.pages[0]?.total

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 md:pt-12 lg:px-8 [font-variant-numeric:lining-nums]">
      <PageHead
        eyebrow="灵感收藏夹"
        meta={total ? `${total} 段` : undefined}
        title="我的收藏"
        dek={
          total ? (
            <>
              已收藏 <span className="font-num font-semibold text-ink-900">{total}</span> 段心动旅程，随时引用路线出发。
            </>
          ) : (
            '把喜欢的路线攻略和游记收藏起来，留给下一次出发。'
          )
        }
      />
      <div className="mt-8 md:mt-10">
        {q.isLoading ? (
          <TripGridSkeleton />
        ) : q.isLoadingError ? (
          <LoadError error={q.error} onRetry={() => q.refetch()} />
        ) : trips.length === 0 ? (
          <EmptyNote title="还没有收藏的旅程" desc="浏览旅程详情页时点击「收藏」，即可在这里快速找回。" action={<TextLink to="/">去发现广场</TextLink>} />
        ) : (
          <>
            <TripGrid trips={trips} />
            {q.hasNextPage && <MoreButton loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()} />}
          </>
        )}
      </div>
    </div>
  )
}
