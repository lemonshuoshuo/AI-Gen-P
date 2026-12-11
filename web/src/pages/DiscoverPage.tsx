import { useState } from 'react'
import { Link } from 'react-router'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Globe2,
  Heart,
  MapPin,
  Route,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { api, type Phase, type TripCard as Trip } from '@/api'
import { EmptyNote, FilterLinks, MoreButton, Reveal, SectionHead, TextLink, cityShort } from '@/components/editorial'
import { GlassBadge, GlassCard, GlassPillButton } from '@/components/liquid-glass'
import { PlaceRow } from '@/components/place/PlaceCard'
import { TripCover, TripGrid, TripGridSkeleton, kmShort } from '@/components/trip/TripCard'
import { Avatar, LoadError, buttonClass } from '@/components/ui'
import { useSite } from '@/hooks/useSite'
import { cn } from '@/lib/cn'
import { dateRange, dayjs } from '@/lib/format'
import { flattenPages } from '@/lib/pages'
import { useAuth } from '@/stores/auth'
import { useTheme } from '@/theme'

type Tab = 'featured' | 'latest' | 'hot' | 'following'

const phaseOptions: { value: Phase | ''; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'finished', label: '游记' },
  { value: 'planning', label: '路线攻略' },
  { value: 'ongoing', label: '旅行中' },
]

const tabOptions: { value: Tab; label: string }[] = [
  { value: 'latest', label: '最新' },
  { value: 'hot', label: '热门' },
  { value: 'featured', label: '精选' },
  { value: 'following', label: '关注' },
]

const featureCards = [
  {
    icon: Route,
    tone: 'bg-brand-50 text-brand-600',
    t: '计划 vs 实际对照',
    d: '出发前规划路线，旅途中按站打卡，归来自动生成计划与实际的逐站对比。',
    to: '/trips/new',
  },
  {
    icon: ShieldAlert,
    tone: 'bg-red-50 text-red-600',
    t: '真实打卡避雷榜',
    d: '聚合公开旅程的真实评价，推荐、一般与踩雷一目了然，出发前先避坑。',
    to: '/places?sort=avoid',
  },
  {
    icon: Globe2,
    tone: 'bg-sky-50 text-sky-600',
    t: '3D 足迹地图点亮',
    d: '把走过的每一座城市与省份点亮成 3D 光柱，沉浸回放整段旅途轨迹。',
    to: '/footprints',
  },
  {
    icon: Heart,
    tone: 'bg-pink-50 text-pink-600',
    t: '我们的共享空间',
    d: '与伴侣、挚友或家人建立专属空间，共同编辑行程、汇集彼此的足迹。',
    to: '/together',
  },
]

type CoverData = {
  hero: Trip | null
  heroFeatured: boolean
  story: Trip | null
  storyFeatured: boolean
}

function useCover() {
  return useQuery({
    queryKey: ['trips', 'cover-story'],
    queryFn: async (): Promise<CoverData> => {
      const featured = (await api.trips.list({ tab: 'featured', page_size: 8 })).items
      const hot = featured.length < 2 || !featured.some((t) => t.cover_url) ? (await api.trips.list({ tab: 'hot', page_size: 8 })).items : []
      const hero = featured.find((t) => t.cover_url) ?? hot.find((t) => t.cover_url) ?? null
      const pool = [...featured.map((t) => ({ t, featured: true })), ...hot.map((t) => ({ t, featured: false }))].filter((x) => x.t.id !== hero?.id)
      return {
        hero,
        heroFeatured: !!hero && featured.some((t) => t.id === hero.id),
        story: pool[0]?.t ?? null,
        storyFeatured: pool[0]?.featured ?? false,
      }
    },
    staleTime: 5 * 60_000,
  })
}

function tripFacts(t: Trip) {
  return [
    t.author.nickname || t.author.username,
    t.days > 0 && `${t.days} 天`,
    t.distance_km > 0 && `${kmShort(t.distance_km)} km`,
    t.cities.length > 0 && t.cities.slice(0, 3).map(cityShort).join(' · '),
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * 首屏 Hero Showcase：
 * - 有封面照片时：圆角电影感视觉画幅 + 真实 WebGL2 液态玻璃按钮（GlassPillButton）与悬浮液态玻璃卡片（GlassCard）
 * - 无封面照片时：清爽平衡的 Apple Bento 双栏首屏（左栏价值主张与操作，右栏路线打卡预览卡）
 */
function Opening({ cover, pending }: { cover: CoverData | undefined; pending: boolean }) {
  const user = useAuth((s) => s.user)
  const { data: site } = useSite()
  const isGlass = useTheme().theme === 'glass'
  const hero = cover?.hero ?? null
  const photo = !!hero
  const [loaded, setLoaded] = useState(false)

  const primaryHref = user ? '/trips/new' : '/register'
  const secondaryHref = site?.ai_enabled ? (user ? '/trips/new?ai=1' : '/register') : '/places'
  const secondaryLabel = site?.ai_enabled ? 'AI 智能规划' : '探索打卡地'

  const quickPlaces = (
    <nav aria-label="快捷入口" className="mt-5 flex flex-wrap items-center gap-2 md:hidden">
      {(
        [
          ['/places', '打卡地'],
          ['/places?sort=rating', '高分榜'],
          ['/places?sort=avoid', '避雷榜'],
        ] as const
      ).map(([to, label]) => (
        <Link
          key={to}
          to={to}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition-colors',
            photo
              ? 'bg-white/15 text-white/90 ring-1 ring-white/25 backdrop-blur-md hover:bg-white/25'
              : 'border border-line bg-surface/70 text-ink-700 hover:text-ink-900',
          )}
        >
          {to === '/places' && <MapPin className="size-3" strokeWidth={1.8} />}
          {label}
        </Link>
      ))}
    </nav>
  )

  if (photo && hero) {
    return (
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 md:pt-7 lg:px-8">
        <div className="relative isolate flex min-h-[27rem] flex-col justify-between overflow-hidden rounded-3xl bg-ink-900 p-6 shadow-float sm:p-9 md:min-h-[32rem] lg:p-12">
          <img
            src={hero.cover_url}
            alt=""
            onLoad={() => setLoaded(true)}
            className={cn(
              'absolute inset-0 -z-10 size-full scale-[1.03] object-cover transition-[opacity,scale] duration-1000 ease-out',
              loaded ? 'scale-100 opacity-100' : 'opacity-0',
            )}
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/30 to-black/15" />
          <div
            aria-hidden
            className="absolute inset-0 -z-10"
            style={{ background: 'radial-gradient(ellipse 75% 65% at 25% 45%, rgb(0 0 0 / 0.42), transparent 75%)' }}
          />

          <div className="flex items-center justify-between gap-4">
            {isGlass ? (
              <GlassBadge tint={0.58} className="h-7 w-56 bg-black/50 text-white">
                {`${site?.name || 'TripHub'} · 旅行路线与真实足迹`}
              </GlassBadge>
            ) : (
              <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-black/45 px-3 text-xs font-medium text-white/90 ring-1 ring-white/20 backdrop-blur-md">
                <Sparkles className="size-3.5" />
                {site?.name || 'TripHub'} · 旅行路线与真实足迹
              </span>
            )}
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h1 className="text-display-xl animate-slide-up max-w-xl tracking-tight text-balance text-white [text-shadow:0_2px_28px_rgb(0_0_0/0.28)]">
                规划每一次出发，
                <br />
                点亮走过的山海。
              </h1>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/80 sm:text-base">
                记录每一站的真实体验与避雷建议，一键引用心仪路线，让旅途轨迹汇聚成专属于你的 3D 足迹地图。
              </p>
              {/* 同行按钮等高 48px（size="lg"），间距 12px（gap-3 >= 8px 透镜安全间距） */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                {isGlass ? (
                  <>
                    <GlassPillButton asChild size="lg" icon={<ArrowRight className="size-4" />} iconPosition="end" className="text-white">
                      <Link to={primaryHref}>开始规划旅程</Link>
                    </GlassPillButton>
                    <GlassPillButton
                      asChild
                      size="lg"
                      material="tinted"
                      tint={0.35}
                      icon={site?.ai_enabled ? <Sparkles className="size-4" /> : <Compass className="size-4" />}
                      className="text-white"
                    >
                      <Link to={secondaryHref}>{secondaryLabel}</Link>
                    </GlassPillButton>
                  </>
                ) : (
                  <>
                    <Link to={primaryHref} className={buttonClass({ size: 'lg', className: 'bg-white text-black hover:bg-white/90' })}>
                      开始规划旅程
                      <ArrowRight className="size-4" strokeWidth={1.75} />
                    </Link>
                    <Link
                      to={secondaryHref}
                      className={buttonClass({ variant: 'outline', size: 'lg', className: 'border-white/45 text-white hover:border-white hover:bg-white/10' })}
                    >
                      {secondaryLabel}
                    </Link>
                  </>
                )}
              </div>
              {quickPlaces}
            </div>

            <div className="lg:col-span-5 lg:justify-self-end">
              <Link to={`/trips/${hero.id}`} className="group block w-full max-w-md">
                {isGlass ? (
                  <GlassCard
                    tint={0.58}
                    optics={{ tintColor: '#1c1c1e', borderColor: '#ffffff', borderAlpha: 0.38 }}
                    className="rounded-2xl p-4 !text-white transition-transform duration-300 group-hover:-translate-y-0.5 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-white/75">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <span className="size-1.5 rounded-full bg-emerald-400" />
                        {cover?.heroFeatured ? '精选封面旅程' : '热门旅程'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-white/75 transition-transform group-hover:translate-x-0.5">
                        查看详情 <ArrowUpRight className="size-3.5" />
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-1 text-base font-semibold text-white">{hero.title}</p>
                    <p className="mt-1 truncate text-xs text-white/70">{tripFacts(hero)}</p>
                  </GlassCard>
                ) : (
                  <div className="rounded-2xl border border-white/20 bg-black/45 p-4 text-white backdrop-blur-md transition hover:bg-black/55 sm:p-5">
                    <div className="flex items-center justify-between text-xs text-white/70">
                      <span>{cover?.heroFeatured ? '精选封面旅程' : '热门旅程'}</span>
                      <ArrowUpRight className="size-4" />
                    </div>
                    <p className="font-display mt-1.5 line-clamp-1 text-base text-white">{hero.title}</p>
                    <p className="mt-1 truncate text-xs text-white/70">{tripFacts(hero)}</p>
                  </div>
                )}
              </Link>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 md:pt-8 lg:px-8">
      <div
        className={cn(
          'grid gap-6 lg:grid-cols-12 lg:items-stretch',
          pending && 'opacity-90',
        )}
      >
        <div
          className="th-card relative flex flex-col justify-between overflow-hidden p-7 sm:p-10 lg:col-span-7 lg:p-12"
          style={{
            backgroundImage:
              'radial-gradient(85% 75% at 10% 0%, color-mix(in oklab, var(--color-brand-400) 14%, transparent), transparent 68%), radial-gradient(75% 70% at 95% 100%, color-mix(in oklab, var(--color-sky-400) 12%, transparent), transparent 70%)',
          }}
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-600 ring-1 ring-brand-500/15">
              <Sparkles className="size-3.5" strokeWidth={2} />
              {site?.name || 'TripHub'} · 智能旅行手记
            </span>
            <h1 className="text-display-xl animate-slide-up mt-5 tracking-tight text-balance text-ink-900">
              规划每一次出发，
              <br />
              点亮走过的山海。
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink-500">
              每个打卡点都沉淀真实体验，推荐与避雷一目了然；看中别人的好路线一键引用，归来自动点亮你的 3D 城市足迹。
            </p>
          </div>

          <div className="mt-8">
            <div className="flex flex-wrap items-center gap-3">
              <Link to={primaryHref} className={buttonClass({ size: 'lg' })}>
                开始规划旅程
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
              {isGlass ? (
                <GlassPillButton
                  asChild
                  size="lg"
                  icon={site?.ai_enabled ? <Sparkles className="size-4" /> : <Compass className="size-4" />}
                >
                  <Link to={secondaryHref}>{secondaryLabel}</Link>
                </GlassPillButton>
              ) : (
                <Link to={secondaryHref} className={buttonClass({ variant: 'outline', size: 'lg' })}>
                  {secondaryLabel}
                </Link>
              )}
            </div>
            {quickPlaces}
          </div>
        </div>

        {/* 右栏：路线对照与实时足迹示意 Bento 卡 */}
        <div className="th-card flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow !text-brand-600">行程实时对照</span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">江南五日 · 示例</span>
            </div>
            <p className="font-display mt-2 text-lg text-ink-900">从路线规划到真实打卡</p>

            <ol className="mt-5 space-y-3">
              {[
                { city: '上海 · 武康路街区', meta: 'Day 01 · 已打卡 · 推荐', done: true },
                { city: '杭州 · 西湖茅家埠', meta: 'Day 02 · 已打卡 · 清幽少人', done: true },
                { city: '黄山 · 宏村古镇', meta: 'Day 03 · 计划前往 · 下一站推荐', done: false },
              ].map((s, idx) => (
                <li
                  key={s.city}
                  className="flex items-center gap-3.5 rounded-2xl border border-line/70 bg-surface/65 px-4 py-3"
                >
                  <span
                    className={cn(
                      'font-num flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                      s.done ? 'bg-brand-fill text-on-brand' : 'border border-dashed border-ink-400 text-ink-500',
                    )}
                  >
                    0{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{s.city}</p>
                    <p className="truncate text-xs text-ink-500">{s.meta}</p>
                  </div>
                  {s.done && <CheckCircle2 className="size-4 shrink-0 text-emerald-500" strokeWidth={2} />}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-line/70 pt-4 text-xs text-ink-500">
            <span>支持一键引用路线，自动过滤踩雷点</span>
            <Link to="/footprints" className="inline-flex items-center gap-1 font-medium text-brand-600 hover:text-brand-700">
              查看 3D 足迹 <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/** 精选旅程横向 Bento 大卡 */
function CoverStory({ trip: t, featured }: { trip: Trip; featured: boolean }) {
  const cities = (t.cities ?? []).map(cityShort)
  const summary =
    t.summary ||
    [
      cities.length ? `从${cities[0]}出发` : '一段旅程',
      t.days > 0 && `，${t.days} 天`,
      t.waypoint_count > 0 && `，沿途 ${t.waypoint_count} 个打卡点`,
      '。每一站的去留与评价都记在这里。',
    ]
      .filter(Boolean)
      .join('')
  const stats = [
    { v: t.days || '—', u: '天', l: '行程天数' },
    { v: t.distance_km > 0 ? kmShort(t.distance_km) : '—', u: 'km', l: '总里程' },
    { v: t.waypoint_count, u: '处', l: '打卡站点' },
  ]
  return (
    <Reveal as="section" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 md:pt-16 lg:px-8" aria-labelledby="cover-title">
      <Link
        to={`/trips/${t.id}`}
        className="th-card group grid gap-6 overflow-hidden p-4 transition-all duration-300 hover:shadow-float sm:p-6 lg:grid-cols-12 lg:items-center lg:gap-8"
      >
        <div className="min-w-0 lg:col-span-7">
          <div className="@container relative aspect-[16/10] overflow-hidden rounded-image bg-surface-2">
            <div className="size-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
              <TripCover trip={t} full landscape />
            </div>
            <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
              <Sparkles className="size-3 text-amber-300" />
              {featured ? '编辑精选' : '本周热读'}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between px-1 lg:col-span-5 lg:px-0">
          <div>
            {cities.length > 0 && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-brand-600">
                <MapPin className="size-3.5 shrink-0" strokeWidth={1.8} />
                <span className="truncate">
                  {cities.slice(0, 5).join(' · ')}
                  {cities.length > 5 && ' 等'}
                </span>
              </p>
            )}
            <h2
              id="cover-title"
              className="text-display-md mt-2 text-balance text-ink-900 transition-colors group-hover:text-brand-600 [font-feature-settings:'halt'] [font-variant-numeric:lining-nums]"
            >
              {t.title}
            </h2>
            <p className="mt-3 line-clamp-3 text-[14.5px] leading-relaxed text-pretty text-ink-500">{summary}</p>
          </div>

          <div className="mt-6">
            <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-ink-100/65 p-3.5">
              {stats.map((s) => (
                <div key={s.l} className="min-w-0">
                  <dt className="text-[11px] font-medium text-ink-500">{s.l}</dt>
                  <dd className="mt-1 flex items-baseline gap-1">
                    <span className="font-num text-xl leading-none font-semibold text-ink-900">{s.v}</span>
                    <span className="text-[11px] text-ink-500">{s.u}</span>
                  </dd>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 pt-1">
              <span className="inline-flex min-w-0 items-center gap-2.5">
                <Avatar user={t.author} size={28} />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-ink-900">{t.author.nickname || t.author.username}</span>
                  <span className="font-num block text-[11px] text-ink-400">
                    {t.start_date ? dateRange(t.start_date, t.end_date) : dayjs(t.created_at).format('YYYY.MM.DD')}
                  </span>
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-600 transition-transform group-hover:translate-x-0.5">
                阅读全文
                <ArrowRight className="size-3.5" strokeWidth={2} />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </Reveal>
  )
}

/** 热门打卡地 / 避雷榜：对称双栏 Bento 卡片 */
function PlaceLists() {
  const hot = useQuery({ queryKey: ['places', 'hot-side'], queryFn: () => api.places.list({ sort: 'hot', page_size: 5 }) })
  const avoid = useQuery({ queryKey: ['places', 'avoid-side'], queryFn: () => api.places.list({ sort: 'avoid', page_size: 5 }) })

  const block = (eyebrow: string, title: string, items: typeof hot.data, to: string, variant: 'compact' | 'avoid', delay: number) =>
    !!items?.items.length && (
      <Reveal delay={delay} className="th-card flex min-w-0 flex-col p-5 sm:p-6">
        <SectionHead
          eyebrow={eyebrow}
          count={items.total}
          title={title}
          extra={<TextLink to={to}>全部</TextLink>}
        />
        <ol className="mt-4 divide-y divide-line/70">
          {items.items.map((p, i) => (
            <li key={p.id}>
              <PlaceRow place={p} rank={i + 1} variant={variant} />
            </li>
          ))}
        </ol>
      </Reveal>
    )

  if (!hot.data?.items.length && !avoid.data?.items.length) return null
  return (
    <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20 lg:px-8" aria-label="打卡地榜单">
      <div className="grid gap-6 lg:grid-cols-2">
        {block('热门打卡地', '大家去得最多', hot.data, '/places?sort=hot', 'compact', 0)}
        {block('真实避雷榜', '出发前先避坑', avoid.data, '/places?sort=avoid', 'avoid', 80)}
      </div>
    </section>
  )
}

/** 功能导览：四张简洁圆润的 Apple Bento 卡片 */
function FeatureBento() {
  return (
    <Reveal as="section" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20 lg:px-8" aria-label="核心体验">
      <SectionHead eyebrow="探索更多" title="一站式旅行记录体验" />
      <nav className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {featureCards.map((x) => {
          const Icon = x.icon
          return (
            <Link
              key={x.t}
              to={x.to}
              className="th-card group flex flex-col justify-between gap-6 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-float sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className={cn('inline-flex size-10 items-center justify-center rounded-2xl', x.tone)}>
                  <Icon className="size-5" strokeWidth={1.8} />
                </span>
                <ArrowUpRight className="size-4 text-ink-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink-900" />
              </div>
              <div>
                <h3 className="font-display text-[length:var(--text-card)] leading-snug text-ink-900">{x.t}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">{x.d}</p>
              </div>
            </Link>
          )
        })}
      </nav>
    </Reveal>
  )
}

export default function DiscoverPage() {
  const user = useAuth((s) => s.user)
  const [tab, setTab] = useState<Tab>('latest')
  const [phase, setPhase] = useState<Phase | ''>('')
  const cover = useCover()
  const q = useInfiniteQuery({
    queryKey: ['trips', tab, phase],
    queryFn: ({ pageParam }) => api.trips.list({ tab, phase, page: pageParam, page_size: 18 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.page_size < last.total ? last.page + 1 : undefined),
    enabled: tab !== 'following' || !!user,
  })
  const all = flattenPages(q.data?.pages)
  const total = q.data?.pages[0]?.total
  const shownAbove = new Set([cover.data?.hero?.id, cover.data?.story?.id].filter((x): x is number => x != null))
  const rest = tab === 'latest' && !phase ? all.filter((t) => !shownAbove.has(t.id)) : all
  const trips = rest.length ? rest : all

  return (
    <div className="[font-variant-numeric:lining-nums]">
      <Opening cover={cover.data} pending={cover.isPending} />
      {cover.data?.story && <CoverStory trip={cover.data.story} featured={cover.data.storyFeatured} />}

      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20 lg:px-8" aria-labelledby="journal-title">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead
            id="journal-title"
            eyebrow="社区广场"
            count={total != null ? `${total} 篇` : undefined}
            title="大家的旅程"
          />
          <div className="flex flex-wrap items-center gap-3">
            <FilterLinks<Phase | ''> label="类型" value={phase} onChange={setPhase} options={phaseOptions} />
            <FilterLinks<Tab> label="排序" value={tab} onChange={setTab} options={tabOptions} />
          </div>
        </div>

        <div className="mt-7 md:mt-8">
          {tab === 'following' && !user ? (
            <EmptyNote
              title="登录后查看关注动态"
              desc="关注喜欢的旅行者，他们发布新旅程时会第一时间出现在这里。"
              action={<TextLink to="/login">去登录</TextLink>}
            />
          ) : q.isLoading ? (
            <TripGridSkeleton n={6} layout="journal" />
          ) : q.isLoadingError ? (
            <LoadError error={q.error} onRetry={() => q.refetch()} />
          ) : trips.length === 0 ? (
            <EmptyNote
              title={tab === 'following' ? '关注的人还没有公开旅程' : '这里还没有公开旅程'}
              desc="规划或记录你的第一段旅行，点亮第一座城市。"
              action={user && <TextLink to="/trips/new">创建旅程</TextLink>}
            />
          ) : (
            <>
              <TripGrid trips={trips} layout="journal" />
              {q.hasNextPage && <MoreButton loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()} />}
            </>
          )}
        </div>
      </section>

      <PlaceLists />
      <FeatureBento />
    </div>
  )
}
