import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Heart, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage, type Phase, type TripCard, type UserBrief, type Visibility } from '@/api'
import { EmptyNote, FilterLinks, LabelRow, MoreButton, PageHead, TextLink, cityShort } from '@/components/editorial'
import { TripGrid, TripGridSkeleton } from '@/components/trip/TripCard'
import { Avatar, Button, LoadError } from '@/components/ui'
import { fromNow } from '@/lib/format'
import { phases, visibilities } from '@/lib/meta'
import { flattenPages } from '@/lib/pages'

type TripInvite = { trip: TripCard; from: UserBrief; created_at: string }

function MiniCover({ trip }: { trip: TripCard }) {
  return (
    <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-50 text-brand-700">
      {trip.cover_url ? (
        <img src={trip.cover_thumb_url || trip.cover_url} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <span className="font-display text-sm font-semibold">{cityShort(trip.cities?.[0] ?? '').slice(0, 2) || '旅'}</span>
      )}
    </div>
  )
}

function InviteRow({ inv }: { inv: TripInvite }) {
  const qc = useQueryClient()
  const m = useMutation({
    mutationFn: (accept: boolean) => (accept ? api.trips.acceptInvite(inv.trip.id) : api.trips.declineInvite(inv.trip.id)),
    onSuccess: (_, accept) => {
      toast.success(accept ? '已加入旅程，一起规划吧' : '已拒绝邀请')
      qc.invalidateQueries({ queryKey: ['me', 'invites'] })
      qc.invalidateQueries({ queryKey: ['notifications'] })
      if (accept) qc.invalidateQueries({ queryKey: ['my-trips'] })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })
  const from = inv.from.nickname || inv.from.username
  return (
    <li className="flex items-center gap-4 py-4">
      <MiniCover trip={inv.trip} />
      <div className="min-w-0 flex-1">
        <Link to={`/trips/${inv.trip.id}`} className="font-display line-clamp-1 text-[length:var(--text-card)] text-ink-900 transition-colors hover:text-brand-600">
          {inv.trip.title}
        </Link>
        <div className="caption mt-1 flex items-center gap-2 text-xs">
          <Avatar user={inv.from} size={18} />
          <span className="truncate">
            <span className="font-medium text-ink-800">{from}</span> 邀请你共同编辑 · {fromNow(inv.created_at)}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button size="sm" loading={m.isPending && m.variables} disabled={m.isPending} onClick={() => m.mutate(true)}>
          接受
        </Button>
        <Button size="sm" variant="ghost" loading={m.isPending && !m.variables} disabled={m.isPending} onClick={() => m.mutate(false)}>
          拒绝
        </Button>
      </div>
    </li>
  )
}

export default function MyTripsPage() {
  const nav = useNavigate()
  const [phase, setPhase] = useState<Phase | ''>('')
  const [visibility, setVisibility] = useState<Visibility | ''>('')
  const q = useInfiniteQuery({
    queryKey: ['my-trips', phase, visibility],
    queryFn: ({ pageParam }) => api.me.trips({ phase, visibility, page: pageParam, page_size: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.page_size < last.total ? last.page + 1 : undefined),
  })
  const invites = useQuery({ queryKey: ['me', 'invites'], queryFn: api.me.invites })
  const trips = flattenPages(q.data?.pages)
  const total = q.data?.pages[0]?.total
  const filtered = phase !== '' || visibility !== ''
  const tripInvites = invites.data?.trip_invites ?? []
  const spaceInvites = invites.data?.space_invites
  const partnerInvites = spaceInvites ? [] : (invites.data?.partner_invites ?? [])

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 md:pt-12 lg:px-8 [font-variant-numeric:lining-nums]">
      <PageHead
        eyebrow="个人行程库"
        meta={total != null && !filtered ? `${total} 段` : undefined}
        title="我的旅程"
        dek={
          total != null && !filtered ? (
            <>
              共记录 <span className="font-num font-semibold text-ink-900">{total}</span> 段旅程，涵盖你独立创建与多人协作的行程。
            </>
          ) : (
            '管理你创建和参与协作的全部旅程。'
          )
        }
        actions={
          <Button size="md" icon={<Plus className="size-4" strokeWidth={2} />} onClick={() => nav('/trips/new')}>
            新建旅程
          </Button>
        }
      />

      {spaceInvites && spaceInvites.length > 0 && (
        <Link
          to="/spaces"
          className="th-card group mt-6 flex items-center gap-3 px-4 py-3.5 text-sm text-ink-700 transition hover:shadow-float"
        >
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-600">
            <Heart className="size-4" strokeWidth={1.8} />
          </span>
          <span className="min-w-0 flex-1 truncate">
            <span className="font-semibold text-ink-900">{spaceInvites[0].inviter.nickname || spaceInvites[0].inviter.username}</span> 邀请你加入「
            {spaceInvites[0].space.name}」{spaceInvites.length > 1 && ` 等 ${spaceInvites.length} 个空间邀请`}
          </span>
          <ChevronRight className="size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      {partnerInvites.length > 0 && (
        <Link
          to="/together"
          className="th-card group mt-6 flex items-center gap-3 px-4 py-3.5 text-sm text-ink-700 transition hover:shadow-float"
        >
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-600">
            <Heart className="size-4" strokeWidth={1.8} />
          </span>
          <span className="min-w-0 flex-1 truncate">
            <span className="font-semibold text-ink-900">{partnerInvites[0].from.nickname || partnerInvites[0].from.username}</span> 邀请你绑定情侣空间
          </span>
          <ChevronRight className="size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      {tripInvites.length > 0 && (
        <section className="mt-8" aria-labelledby="invites-title">
          <LabelRow id="invites-title" label="待处理的协作邀请" count={tripInvites.length} className="mb-2.5 px-1" />
          <ul className="th-card max-w-4xl divide-y divide-line/70 px-4 sm:px-5">
            {tripInvites.map((inv) => (
              <InviteRow key={inv.trip.id} inv={inv} />
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-4 border-b border-line/70 pb-5">
        <FilterLinks<Phase | ''>
          label="阶段"
          value={phase}
          onChange={setPhase}
          options={[{ value: '', label: '全部' }, ...(Object.keys(phases) as Phase[]).map((p) => ({ value: p, label: phases[p].label }))]}
        />
        <FilterLinks<Visibility | ''>
          label="可见"
          value={visibility}
          onChange={setVisibility}
          options={[
            { value: '', label: '全部' },
            ...(Object.keys(visibilities) as Visibility[]).map((v) => ({ value: v, label: visibilities[v].label })),
          ]}
        />
      </div>

      <div className="mt-7">
        {q.isLoading ? (
          <TripGridSkeleton />
        ) : q.isLoadingError ? (
          <LoadError error={q.error} onRetry={() => q.refetch()} />
        ) : trips.length === 0 ? (
          filtered ? (
            <EmptyNote title="没有符合条件的旅程" desc="尝试切换其他筛选条件。" />
          ) : (
            <EmptyNote
              title="还没有创建旅程"
              desc="规划一条期待已久的路线，或记录一次说走就走的出发。"
              action={<TextLink to="/trips/new">创建第一段旅程</TextLink>}
            />
          )
        ) : (
          <>
            <TripGrid trips={trips} showAuthor={false} />
            {q.hasNextPage && <MoreButton loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()} />}
          </>
        )}
      </div>
    </div>
  )
}
