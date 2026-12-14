import { useEffect, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Bell,
  Bookmark,
  ChevronRight,
  Footprints,
  Heart,
  LogOut,
  Map as MapIcon,
  PenLine,
  Settings,
  Shield,
  User,
} from 'lucide-react'
import { api } from '@/api'
import { useSpaces } from '@/components/space'
import { Avatar, Button, buttonClass } from '@/components/ui'
import { useSite } from '@/hooks/useSite'
import { cn } from '@/lib/cn'
import { dayjs, fmtCount } from '@/lib/format'
import { isAdmin, useAuth } from '@/stores/auth'

interface LinkItem {
  to: string
  label: string
  icon: typeof User
  tone: string
  extra?: ReactNode
}

function Badge({ n, unit, prefix }: { n: number | string; unit: string; prefix?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600">
      <span>
        {prefix}
        <span className="font-num">{n}</span> {unit}
      </span>
    </span>
  )
}

/** Apple iOS / macOS 风格分组菜单卡片 */
function GroupCard({ label, items }: { label: string; items: LinkItem[] }) {
  return (
    <section className="animate-slide-up">
      <p className="mb-2 px-1 text-xs font-semibold text-ink-500">{label}</p>
      <ul className="th-card divide-y divide-line/70 overflow-hidden px-4 sm:px-5">
        {items.map((it) => {
          const Icon = it.icon
          return (
            <li key={it.to}>
              <Link to={it.to} className="group flex items-center gap-3.5 py-3.5 transition-colors">
                <span className={cn('inline-flex size-9 shrink-0 items-center justify-center rounded-xl', it.tone)}>
                  <Icon className="size-4.5" strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium text-ink-900 transition-colors group-hover:text-brand-600">
                    {it.label}
                  </span>
                </span>
                {it.extra && <span className="max-w-[50%] truncate text-xs text-ink-500">{it.extra}</span>}
                <ChevronRight
                  className="size-4 shrink-0 text-ink-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-ink-700"
                  strokeWidth={1.8}
                />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function MePage() {
  const user = useAuth((s) => s.user)!
  const logout = useAuth((s) => s.logout)
  const nav = useNavigate()
  const { data: site } = useSite()
  const profile = useQuery({ queryKey: ['user', user.username], queryFn: () => api.users.get(user.username) })
  const { data: unread = 0 } = useQuery({
    queryKey: ['unread'],
    queryFn: api.notifications.unreadCount,
    select: (d) => d.count,
  })
  const invites = useQuery({ queryKey: ['me', 'invites'], queryFn: api.me.invites })
  useEffect(() => {
    void useAuth.getState().refreshMe()
  }, [])

  const cur = site?.levels.find((l) => l.level === user.level)
  const next = site?.levels.find((l) => l.level === user.level + 1)
  const nextExp = user.next_level_exp ?? null
  const base = cur?.min_exp ?? 0
  const progress = nextExp ? Math.min(1, Math.max(0, (user.exp - base) / Math.max(1, nextExp - base))) : 1
  const tripInvites = invites.data?.trip_invites.length ?? 0
  const spaceInvites = invites.data?.space_invites?.length ?? invites.data?.partner_invites.length ?? 0
  const spaces = useSpaces().data
  const defaultSpace = spaces?.find((s) => s.is_default)
  const stats = profile.data?.stats
  const name = user.nickname || user.username

  const main: LinkItem[] = [
    { to: `/u/${user.username}`, label: '我的公开主页', icon: User, tone: 'bg-brand-50 text-brand-600' },
    {
      to: '/me/trips',
      label: '我的旅程',
      icon: MapIcon,
      tone: 'bg-sky-50 text-sky-600',
      extra: tripInvites > 0 && <Badge n={tripInvites} unit="个邀请" />,
    },
    { to: '/me/favorites', label: '我的收藏', icon: Bookmark, tone: 'bg-amber-50 text-amber-600' },
    { to: '/footprints', label: '3D 足迹地图', icon: Footprints, tone: 'bg-emerald-50 text-emerald-600' },
    {
      to: '/together',
      label: '我们的空间',
      icon: Heart,
      tone: 'bg-pink-50 text-pink-600',
      extra:
        spaceInvites > 0 ? (
          <Badge n={spaceInvites} unit="个空间邀请" />
        ) : spaces?.length ? (
          `${spaces.length} 个空间${defaultSpace ? ` · ${defaultSpace.name}` : ''}`
        ) : (
          '与伴侣或朋友共享足迹'
        ),
    },
  ]

  const more: LinkItem[] = [
    {
      to: '/notifications',
      label: '消息通知',
      icon: Bell,
      tone: 'bg-violet-50 text-violet-600',
      extra: unread > 0 && <Badge n={unread > 99 ? '99+' : unread} unit="条未读" />,
    },
    { to: '/settings', label: '账号与外观设置', icon: Settings, tone: 'bg-ink-100 text-ink-700' },
    ...(isAdmin(user) ? [{ to: '/admin', label: '管理后台', icon: Shield, tone: 'bg-brand-50 text-brand-600' }] : []),
  ]

  const figures = [
    ['旅程', stats?.trips],
    ['粉丝', stats?.followers],
    ['关注', stats?.following],
    ['获赞', stats?.likes],
  ] as const

  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 pb-20 sm:px-6 md:pt-12 lg:px-8 [font-variant-numeric:lining-nums]">
      {/* 顶部个人名片卡 */}
      <header className="th-card animate-slide-up p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar user={user} size={64} className="ring-2 ring-line/60" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display truncate text-2xl font-semibold tracking-tight text-ink-900">{name}</h1>
                <span className="font-num rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600">
                  Lv.{user.level} {user.level_name}
                </span>
                {isAdmin(user) && (
                  <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-medium text-ink-600">管理员</span>
                )}
              </div>
              <p className="mt-1 truncate text-xs text-ink-500">
                @{user.username}
                {user.created_at && ` · ${dayjs(user.created_at).format('YYYY 年 M 月')}加入`}
                {user.partner && ` · 与 ${user.partner.nickname || user.partner.username} 同行`}
              </p>
            </div>
          </div>
          <Link to="/settings" className={buttonClass({ variant: 'outline', size: 'sm' })}>
            <PenLine className="size-3.5" strokeWidth={1.75} />
            编辑资料
          </Link>
        </div>

        {/* 数据四宫格 */}
        <div className="mt-6 grid grid-cols-4 gap-2.5 rounded-2xl bg-ink-100/60 p-3.5 text-center sm:gap-4 sm:p-4">
          {figures.map(([label, v]) => (
            <Link key={label} to={`/u/${user.username}`} className="group min-w-0 rounded-xl py-1 transition-colors hover:bg-surface/60">
              <p className="font-num text-xl leading-none font-semibold text-ink-900 transition-colors group-hover:text-brand-600 sm:text-2xl">
                {v == null ? '–' : fmtCount(v)}
              </p>
              <p className="mt-1.5 text-xs text-ink-500">{label}</p>
            </Link>
          ))}
        </div>

        {/* 等级进度条 */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs text-ink-500">
            <span>
              当前经验 <span className="font-num font-semibold text-ink-900">{user.exp}</span>
              {nextExp ? <span className="font-num"> / {nextExp}</span> : ' · 已满级'}
            </span>
            {nextExp && (
              <span>
                距离 <span className="font-num font-medium text-ink-800">Lv.{user.level + 1}</span>
                {next ? ` ${next.name}` : ''} 还差{' '}
                <span className="font-num font-semibold text-brand-600">{Math.max(0, nextExp - user.exp)}</span>
              </span>
            )}
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-ink-100"
            role="progressbar"
            aria-label="升级进度"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div className="h-full rounded-full bg-brand-fill transition-all duration-700" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      </header>

      <div className="mt-7 space-y-7">
        <GroupCard label="旅行与足迹" items={main} />
        <GroupCard label="消息与设置" items={more} />
      </div>

      <div className="mt-8 flex justify-center">
        <Button
          variant="outline"
          className="text-red-600 hover:text-red-600"
          icon={<LogOut className="size-4" strokeWidth={1.75} />}
          onClick={async () => {
            await nav('/', { replace: true })
            await logout()
          }}
        >
          退出当前账号
        </Button>
      </div>
    </div>
  )
}
