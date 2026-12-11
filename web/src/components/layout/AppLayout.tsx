import { useEffect, useState, type ReactNode } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Bell,
  Bookmark,
  Compass,
  Footprints,
  Heart,
  LogOut,
  Map as MapIcon,
  Plus,
  Search,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react'
import { api } from '@/api'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { useSpaceInvites } from '@/components/space'
import { Avatar, Button, Menu, MenuItem } from '@/components/ui'
import { useSite } from '@/hooks/useSite'
import { cn } from '@/lib/cn'
import { isAdmin, useAuth } from '@/stores/auth'
import { useTheme } from '@/theme'
import { ThemeMenuSection, ThemeToggle } from '@/theme/ThemeControls'

/** 标识：现代圆润的品牌印章 */
export function SealMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn(
        'font-display inline-flex shrink-0 items-center justify-center rounded-xl bg-brand-fill/12 font-semibold text-brand-600 ring-1 ring-brand-500/20',
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.48 }}
      aria-hidden
    >
      迹
    </span>
  )
}

/** 字标：Apple 风格品牌标识 + TripHub */
export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <Link
      to="/"
      className={cn('inline-flex items-center gap-2.5 select-none', light ? 'text-white' : 'text-ink-900', className)}
      aria-label="TripHub 首页"
    >
      <span
        aria-hidden
        className={cn(
          'inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] text-[14px] font-semibold shadow-xs',
          light
            ? 'bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-md'
            : 'bg-brand-fill text-on-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]',
        )}
      >
        <Compass className="size-4.5" strokeWidth={2} />
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="font-display text-[20px] leading-none font-semibold tracking-tight">TripHub</span>
        <span className={cn('hidden text-[11px] font-medium sm:inline', light ? 'text-white/65' : 'text-ink-400')}>旅迹</span>
      </span>
    </Link>
  )
}

const navItems: { to: string; label: string; icon: typeof Compass; end?: boolean; also?: string[] }[] = [
  { to: '/', label: '发现', icon: Compass, end: true },
  { to: '/places', label: '打卡地', icon: MapIcon },
  { to: '/footprints', label: '我的足迹', icon: Footprints },
  { to: '/together', label: '我们', icon: Heart, also: ['/spaces'] },
]

function under(pathname: string, prefixes: string[]) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

function useIncomingSpaceInvites() {
  const user = useAuth((s) => s.user)
  const { data } = useSpaceInvites({ poll: true })
  return user ? (data?.incoming.length ?? 0) : 0
}

function useUnread() {
  const user = useAuth((s) => s.user)
  return useQuery({
    queryKey: ['unread'],
    queryFn: api.notifications.unreadCount,
    enabled: !!user,
    refetchInterval: 60_000,
    select: (d) => d.count,
  })
}

function HeaderSearch() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (q.trim()) nav(`/search?q=${encodeURIComponent(q.trim())}`)
      }}
      className="relative hidden w-52 xl:w-60 lg:block"
    >
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-ink-400" strokeWidth={1.75} />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="搜索旅程、城市、打卡地"
        className="th-field h-9 w-full !rounded-full pr-3.5 pl-9 text-[13px] outline-none placeholder:text-ink-400"
      />
    </form>
  )
}

function UserMenu() {
  const user = useAuth((s) => s.user)!
  const logout = useAuth((s) => s.logout)
  const nav = useNavigate()
  return (
    <Menu
      trigger={(toggle, open) => (
        <button
          type="button"
          onClick={toggle}
          aria-label="账户菜单"
          aria-expanded={open}
          className="inline-flex size-9 items-center justify-center rounded-full ring-ink-900/15 transition hover:ring-2"
        >
          <Avatar user={user} size={32} />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="mb-1 border-b border-line/70 px-3.5 pt-2 pb-3">
            <div className="font-display truncate text-base font-semibold text-ink-900">{user.nickname || user.username}</div>
            <div className="mt-0.5 text-xs text-ink-500">
              <span className="font-num font-medium text-brand-600">Lv.{user.level}</span> {user.level_name} · {user.exp} 经验
            </div>
          </div>
          <MenuItem icon={<User className="size-4" />} onClick={() => (close(), nav(`/u/${user.username}`))}>
            我的主页
          </MenuItem>
          <MenuItem icon={<MapIcon className="size-4" />} onClick={() => (close(), nav('/me/trips'))}>
            我的旅程
          </MenuItem>
          <MenuItem icon={<Bookmark className="size-4" />} onClick={() => (close(), nav('/me/favorites'))}>
            我的收藏
          </MenuItem>
          <MenuItem icon={<Settings className="size-4" />} onClick={() => (close(), nav('/settings'))}>
            账号设置
          </MenuItem>
          {isAdmin(user) && (
            <MenuItem icon={<Shield className="size-4" />} onClick={() => (close(), nav('/admin'))}>
              管理后台
            </MenuItem>
          )}
          <ThemeMenuSection onNavigate={close} />
          <div className="my-1 border-t border-line/70" />
          <MenuItem
            icon={<LogOut className="size-4" />}
            danger
            onClick={async () => {
              close()
              await logout()
              nav('/')
            }}
          >
            退出登录
          </MenuItem>
        </>
      )}
    </Menu>
  )
}

function BellLink() {
  const { data: unread } = useUnread()
  return (
    <Link
      to="/notifications"
      className="relative inline-flex size-9 items-center justify-center rounded-full text-ink-700 transition hover:bg-ink-900/[0.06] hover:text-ink-900"
      aria-label="通知"
    >
      <Bell className="size-[18px]" strokeWidth={1.6} />
      {!!unread && (
        <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-fill px-1 text-[9.5px] font-semibold text-on-brand tabular-nums ring-2 ring-paper">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  )
}

function Header() {
  const user = useAuth((s) => s.user)
  const nav = useNavigate()
  const { pathname } = useLocation()
  const invites = useIncomingSpaceInvites()
  const isGlass = useTheme().theme === 'glass'

  return (
    <header className="glass sticky top-0 z-40 border-b border-line/70">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr] items-center gap-4 px-4 sm:px-6 md:grid-cols-[1fr_auto_1fr] lg:px-8">
        <Logo className="justify-self-start" />

        <nav
          aria-label="主导航"
          className={cn(
            'hidden items-center md:flex',
            isGlass
              ? 'gap-1 rounded-full bg-ink-900/[0.045] p-1 shadow-[inset_0_1px_0_var(--glass-rim-top)] ring-1 ring-ink-900/[0.05] dark:bg-white/[0.06] dark:ring-white/10'
              : 'gap-6',
          )}
        >
          {navItems.map((n) => {
            const active = n.end ? pathname === n.to : under(pathname, [n.to, ...(n.also ?? [])])
            const dot = n.to === '/together' && invites > 0
            return (
              <Link
                key={n.to}
                to={n.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex items-center gap-1.5 text-[13.5px] transition-all duration-200',
                  isGlass
                    ? cn(
                        'h-8 rounded-full px-4',
                        active
                          ? 'bg-surface font-semibold text-ink-900 shadow-xs ring-1 ring-black/[0.04] dark:ring-white/12'
                          : 'font-medium text-ink-600 hover:text-ink-900',
                      )
                    : cn(
                        'py-1 tracking-[0.03em]',
                        active
                          ? 'font-semibold text-ink-900 after:absolute after:inset-x-0 after:-bottom-[19px] after:h-[2px] after:rounded-full after:bg-brand-600'
                          : 'text-ink-500 hover:text-ink-900',
                      ),
                )}
              >
                {n.label}
                {dot && (
                  <>
                    <span aria-hidden className="size-1.5 rounded-full bg-brand-500" />
                    <span className="sr-only">（{invites} 个待回应的空间邀请）</span>
                  </>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center justify-end gap-2">
          <HeaderSearch />
          <Link
            to="/search"
            className="inline-flex size-9 items-center justify-center rounded-full text-ink-700 transition hover:bg-ink-900/[0.06] hover:text-ink-900 lg:hidden"
            aria-label="搜索"
          >
            <Search className="size-[18px]" strokeWidth={1.6} />
          </Link>
          <ThemeToggle className="size-9" />
          {user ? (
            <>
              <Button
                size="sm"
                variant="primary"
                icon={<Plus className="size-4" strokeWidth={2} />}
                className="hidden h-9 px-4 md:inline-flex"
                onClick={() => nav('/trips/new')}
              >
                新旅程
              </Button>
              <BellLink />
              <div className="hidden md:block">
                <UserMenu />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="h-9" onClick={() => nav('/login')}>
                登录
              </Button>
              <Button size="sm" className="h-9 px-4" onClick={() => nav('/register')}>
                注册
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

function TabItem({
  to,
  icon: Icon,
  label,
  active,
  dot,
}: {
  to: string
  icon: typeof Compass
  label: string
  active: boolean
  dot?: string
}) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10.5px] transition-all duration-200',
        active ? 'bg-ink-900/[0.06] font-semibold text-brand-600 dark:bg-white/[0.1]' : 'font-medium text-ink-500 hover:text-ink-800',
      )}
    >
      <span className="relative">
        <Icon className="size-[19px]" strokeWidth={active ? 2 : 1.6} />
        {dot && <span aria-hidden className="absolute -top-0.5 -right-1 size-2 rounded-full bg-brand-500 ring-2 ring-paper" />}
      </span>
      <span>{label}</span>
      {dot && <span className="sr-only">（{dot}）</span>}
    </Link>
  )
}

function MobileTabBar() {
  const user = useAuth((s) => s.user)
  const nav = useNavigate()
  const { pathname } = useLocation()
  const invites = useIncomingSpaceInvites()
  return (
    <nav
      aria-label="底部导航"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="glass pointer-events-auto mx-auto flex max-w-md items-center gap-1 rounded-full border border-line/80 p-1.5 shadow-float">
        <TabItem to="/" icon={Compass} label="发现" active={pathname === '/' || under(pathname, ['/places', '/search'])} />
        <TabItem
          to="/together"
          icon={Heart}
          label="我们"
          active={under(pathname, ['/together', '/spaces'])}
          dot={invites > 0 ? `${invites} 个待回应的空间邀请` : undefined}
        />
        <div className="flex px-1">
          <button
            type="button"
            onClick={() => nav(user ? '/trips/new' : '/login')}
            aria-label="新旅程"
            className="th-btn th-btn-primary inline-flex h-10 w-12 items-center justify-center rounded-full shadow-xs"
          >
            <Plus className="size-5" strokeWidth={2.2} />
          </button>
        </div>
        <TabItem to="/footprints" icon={Footprints} label="足迹" active={under(pathname, ['/footprints'])} />
        <TabItem to={user ? `/me` : '/login'} icon={User} label="我的" active={under(pathname, ['/me', '/settings'])} />
      </div>
    </nav>
  )
}

const ONGOING_DISMISSED_KEY = 'triphub.ongoing-dismissed'

function OngoingTripBar() {
  const user = useAuth((s) => s.user)
  const loc = useLocation()
  const [dismissed, setDismissed] = useState<number | null>(() => {
    try {
      return Number(sessionStorage.getItem(ONGOING_DISMISSED_KEY)) || null
    } catch {
      return null
    }
  })
  const { data: trip } = useQuery({
    queryKey: ['my-trips', 'ongoing', user?.id],
    queryFn: () => api.me.trips({ phase: 'ongoing', page_size: 1 }),
    enabled: !!user,
    staleTime: 0,
    select: (d) => d.items[0] ?? null,
  })
  if (!user || !trip || trip.id === dismissed) return null
  if (loc.pathname === `/trips/${trip.id}` || loc.pathname.startsWith(`/trips/${trip.id}/`)) return null
  const dismiss = () => {
    setDismissed(trip.id)
    try {
      sessionStorage.setItem(ONGOING_DISMISSED_KEY, String(trip.id))
    } catch {
      /* 忽略 */
    }
  }
  return (
    <div className="border-b border-line/70 bg-brand-50/65 text-ink-900 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-2.5 px-4 text-[13px] sm:px-6 lg:px-8">
        <Link to={`/trips/${trip.id}/go`} className="flex min-w-0 flex-1 items-center gap-2.5 py-2">
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-brand-500" />
          </span>
          <span className="rounded-full bg-brand-fill/12 px-2 py-0.5 text-[11px] font-semibold text-brand-600">旅途中</span>
          <span className="min-w-0 flex-1 truncate font-medium text-ink-900">{trip.title}</span>
          <span className="shrink-0 font-medium text-brand-600">继续打卡 →</span>
        </Link>
        <button
          type="button"
          onClick={dismiss}
          className="-mr-1.5 shrink-0 rounded-full p-1.5 text-ink-500 transition hover:bg-ink-900/[0.06] hover:text-ink-900"
          aria-label="暂时隐藏"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}

function Announcement() {
  const { data } = useSite()
  const [hidden, setHidden] = useState(false)
  if (!data?.announcement || hidden) return null
  return (
    <div className="border-b border-line/70 bg-surface/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 text-[13px] text-ink-600 sm:px-6 lg:px-8">
        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-600">公告</span>
        <span className="flex-1">{data.announcement}</span>
        <button type="button" className="text-xs font-medium text-ink-500 hover:text-ink-900" onClick={() => setHidden(true)}>
          知道了
        </button>
      </div>
    </div>
  )
}

export function AppLayout({ children }: { children?: ReactNode }) {
  const loc = useLocation()
  const immersive = /^\/trips\/[^/]+\/edit\/?$/.test(loc.pathname)
  useEffect(() => {
    window.scrollTo(0, 0)
    useAuth.getState().refreshMeIfStale()
  }, [loc.pathname])
  return (
    <div className={cn('flex min-h-dvh flex-col', immersive ? 'md:h-dvh' : 'pb-24 md:pb-0')}>
      <Header />
      <Announcement />
      <OngoingTripBar />
      <main className={cn('flex-1', immersive && 'md:min-h-0')}>{children ?? <Outlet />}</main>
      {!immersive && <SiteFooter />}
      {!immersive && <MobileTabBar />}
    </div>
  )
}
