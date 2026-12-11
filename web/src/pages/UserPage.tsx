import { lazy, Suspense, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Flag, Heart, Settings, UserCheck, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage, isNotFound, type UserProfile } from '@/api'
import { EmptyNote, FilterLinks, MoreButton, SectionHead, TextLink } from '@/components/editorial'
import { ReportDialog } from '@/components/report/ReportDialog'
import { FootprintStats } from '@/components/three/FootprintStats'
import { TripGrid, TripGridSkeleton } from '@/components/trip/TripCard'
import { Avatar, Button, LoadError, Modal, PageLoader, UserName, buttonClass } from '@/components/ui'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { cn } from '@/lib/cn'
import { fmtDate } from '@/lib/format'
import { flattenPages } from '@/lib/pages'

type Tab = 'trips' | 'footprints'

const loadFootprintsView = () => import('@/components/three/FootprintsView')
const FootprintsView = lazy(() => loadFootprintsView().then((m) => ({ default: m.FootprintsView })))

function FollowList({ username, kind, onClose }: { username: string; kind: 'followers' | 'following' | null; onClose: () => void }) {
  const q = useInfiniteQuery({
    queryKey: ['follow-list', username, kind],
    queryFn: ({ pageParam }) =>
      kind === 'followers'
        ? api.users.followers(username, { page: pageParam, page_size: 50 })
        : api.users.following(username, { page: pageParam, page_size: 50 }),
    initialPageParam: 1,
    getNextPageParam: (l) => (l.page * l.page_size < l.total ? l.page + 1 : undefined),
    enabled: !!kind,
  })
  const users = flattenPages(q.data?.pages)
  return (
    <Modal open={!!kind} onClose={onClose} title={kind === 'followers' ? '粉丝' : '关注'}>
      <div>
        {q.isSuccess && users.length === 0 && <p className="py-8 text-center text-sm text-ink-400">暂时还没有</p>}
        <ul className="divide-y divide-line/70">
          {users.map((u) => (
            <li key={u.id}>
              <Link to={`/u/${u.username}`} onClick={onClose} className="group flex min-h-13 items-center gap-3 py-2.5">
                <Avatar user={u} size={36} />
                <UserName user={u} link={false} className="text-[15px] text-ink-900 transition-colors group-hover:text-brand-600" />
                <ChevronRight aria-hidden className="ml-auto size-4 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-700" />
              </Link>
            </li>
          ))}
        </ul>
        {q.hasNextPage && (
          <div className="flex justify-center pt-3">
            <Button variant="outline" size="sm" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
              加载更多
            </Button>
          </div>
        )}
      </div>
    </Modal>
  )
}

function PartnerLink({ partner, className }: { partner: NonNullable<UserProfile['partner']>; className?: string }) {
  return (
    <Link
      to={`/u/${partner.username}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-3 py-1 text-xs font-medium text-pink-700 transition-colors hover:bg-pink-100',
        className,
      )}
    >
      <Heart className="size-3.5 fill-pink-500 text-pink-500" strokeWidth={1.5} />与 {partner.nickname || partner.username} 一起旅行中
    </Link>
  )
}

export default function UserPage() {
  const { username = '' } = useParams()
  const qc = useQueryClient()
  const requireAuth = useRequireAuth()
  const [tab, setTab] = useState<Tab>('trips')
  const [list, setList] = useState<'followers' | 'following' | null>(null)
  const [report, setReport] = useState(false)
  const key = ['user', username]
  const { data: user, isLoading, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.users.get(username) })
  const trips = useInfiniteQuery({
    queryKey: ['user-trips', username],
    queryFn: ({ pageParam }) => api.users.trips(username, { page: pageParam, page_size: 20 }),
    initialPageParam: 1,
    getNextPageParam: (l) => (l.page * l.page_size < l.total ? l.page + 1 : undefined),
    enabled: !!user,
  })
  const fp = useQuery({ queryKey: ['user-footprints', username], queryFn: () => api.users.footprints(username), enabled: !!user && tab === 'footprints' })
  useDocumentTitle(user && (user.nickname || user.username))
  const follow = useMutation({
    mutationFn: () => (user!.is_following ? api.users.unfollow(username) : api.users.follow(username)),
    onSuccess: (r) =>
      qc.setQueryData<UserProfile>(key, (u) => (u ? { ...u, is_following: r.following, stats: { ...u.stats, followers: r.followers } } : u)),
    onError: (e) => toast.error(errorMessage(e)),
  })

  if (isLoading) return <PageLoader />
  if (!user || isNotFound(error))
    return <LoadError className="min-h-[60vh]" error={error} notFoundTitle="用户不存在" onRetry={() => refetch()} />
  const items = flattenPages(trips.data?.pages)

  const stats = [
    { zh: '旅程', n: user.stats.trips },
    { zh: '粉丝', n: user.stats.followers, open: 'followers' as const },
    { zh: '关注', n: user.stats.following, open: 'following' as const },
    { zh: '获赞', n: user.stats.likes },
  ]

  const tripsLabel = user.is_me ? '我的旅程' : 'TA 的旅程'

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 md:pt-12 lg:px-8 [font-variant-numeric:lining-nums]">
      <header className="th-card animate-slide-up p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <Avatar user={user} size={72} className="ring-2 ring-line/60" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display truncate text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
                  {user.nickname || user.username}
                </h1>
                <span className="font-num rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600">
                  Lv.{user.level} {user.level_name}
                </span>
                {user.role === 'admin' && (
                  <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600">管理员</span>
                )}
              </div>
              <p className="mt-1 text-xs text-ink-500">
                @{user.username} · <span className="font-num">{fmtDate(user.created_at)}</span> 加入
              </p>
              {user.partner && <PartnerLink partner={user.partner} className="mt-2.5" />}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {user.is_me ? (
              <Link to="/settings" className={buttonClass({ variant: 'outline' })}>
                <Settings className="size-4" strokeWidth={1.75} />
                编辑资料
              </Link>
            ) : (
              <>
                <Button
                  variant={user.is_following ? 'outline' : 'primary'}
                  loading={follow.isPending}
                  icon={
                    user.is_following ? <UserCheck className="size-4" strokeWidth={1.75} /> : <UserPlus className="size-4" strokeWidth={1.75} />
                  }
                  onClick={() => requireAuth(() => follow.mutate())}
                >
                  {user.is_following ? '已关注' : '关注'}
                </Button>
                <Button variant="ghost" className="w-10 px-0" aria-label="举报" title="举报" onClick={() => requireAuth(() => setReport(true))}>
                  <Flag className="size-4" strokeWidth={1.5} />
                </Button>
              </>
            )}
          </div>
        </div>

        {user.bio && (
          <p className="mt-5 max-w-3xl text-[14.5px] leading-relaxed text-ink-600">{user.bio}</p>
        )}

        <dl className="mt-6 grid grid-cols-4 gap-3 rounded-2xl bg-ink-100/60 p-4 text-center">
          {stats.map((x) => {
            const inner = (
              <>
                <dd className="font-num text-xl leading-none font-semibold text-ink-900 transition-colors sm:text-2xl">{x.n}</dd>
                <dt className="mt-1.5 text-xs text-ink-500">{x.zh}</dt>
              </>
            )
            return x.open ? (
              <button
                key={x.zh}
                type="button"
                onClick={() => setList(x.open)}
                className="rounded-xl py-1 transition-colors hover:bg-surface/70 hover:[&_dd]:text-brand-600"
              >
                {inner}
              </button>
            ) : (
              <div key={x.zh} className="py-1">
                {inner}
              </div>
            )
          })}
        </dl>
      </header>

      <section className="mt-10 md:mt-12" aria-labelledby="user-tab-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHead
            id="user-tab-title"
            eyebrow={tab === 'trips' ? '公开行程' : '点亮地图'}
            count={tab === 'trips' && trips.data ? `${trips.data.pages[0].total} 段` : undefined}
            title={tab === 'trips' ? tripsLabel : '3D 足迹地图'}
          />
          <FilterLinks<Tab>
            value={tab}
            onChange={(t) => {
              if (t === 'footprints') void loadFootprintsView()
              setTab(t)
            }}
            options={[
              { value: 'trips', label: tripsLabel },
              { value: 'footprints', label: '足迹地图' },
            ]}
          />
        </div>

        <div className="mt-7">
          {tab === 'trips' &&
            (trips.isLoading ? (
              <TripGridSkeleton n={6} />
            ) : trips.isLoadingError ? (
              <LoadError error={trips.error} onRetry={() => trips.refetch()} />
            ) : items.length === 0 ? (
              <EmptyNote
                title="还没有公开的旅程"
                desc={user.is_me ? '将旅程可见范围设为公开后，会自动展示在这里。' : '期待 TA 的下一段出发。'}
                action={user.is_me ? <TextLink to="/me/trips">去我的旅程</TextLink> : <TextLink to="/">去发现广场</TextLink>}
              />
            ) : (
              <>
                <TripGrid trips={items} showAuthor={false} />
                {trips.hasNextPage && <MoreButton loading={trips.isFetchingNextPage} onClick={() => trips.fetchNextPage()} />}
              </>
            ))}
          {tab === 'footprints' &&
            (fp.isLoading ? (
              <PageLoader />
            ) : fp.isLoadingError ? (
              <LoadError error={fp.error} onRetry={() => fp.refetch()} />
            ) : fp.data && fp.data.stats.waypoints > 0 ? (
              <>
                <FootprintStats data={fp.data} className="mb-6" />
                <Suspense fallback={<PageLoader />}>
                  <FootprintsView data={fp.data} height="h-[48vh] sm:h-[62vh]" />
                </Suspense>
              </>
            ) : (
              <EmptyNote title="还没有公开的足迹" />
            ))}
        </div>
      </section>
      <FollowList username={username} kind={list} onClose={() => setList(null)} />
      <ReportDialog target={report ? { type: 'user', id: user.id } : null} onClose={() => setReport(false)} />
    </div>
  )
}
