import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Camera } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage, type Me } from '@/api'
import { Note, PageHead } from '@/components/editorial'
import { Avatar, Button, Field, Input, Modal, Textarea } from '@/components/ui'
import { useSite } from '@/hooks/useSite'
import { cn } from '@/lib/cn'
import { fmtBytes } from '@/lib/format'
import { compressImage } from '@/lib/image'
import { isAdmin, useAuth } from '@/stores/auth'
import { useTheme } from '@/theme'
import { ModeSwitch, ThemePicker } from '@/theme/ThemeControls'

const expRules = [
  ['创建旅程', 5],
  ['旅程首次公开', 20],
  ['添加打卡点', 1],
  ['上传照片', 1],
  ['发表评论', 1],
  ['旅程被点赞', 2],
  ['被收藏', 2],
  ['被评论', 1],
  ['被引用', 5],
  ['被关注', 2],
  ['被设为精选', 50],
] as const

const sectionIds = [
  ['appearance', '外观主题'],
  ['profile', '个人资料'],
  ['level', '等级经验'],
  ['storage', '存储空间'],
  ['security', '密码安全'],
  ['delete', '注销账号'],
] as const

const tidyBytes = (n: number) =>
  fmtBytes(n)
    .replace(/\.0+(?=\s)/, '')
    .replace(/(\.\d*?)0+(?=\s)/, '$1')

function Section({
  id,
  eyebrow,
  index,
  title,
  desc,
  children,
}: {
  id: string
  eyebrow: string
  index: number
  title: string
  desc?: ReactNode
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="animate-slide-up scroll-mt-24 [animation-fill-mode:backwards]"
      style={{ animationDelay: `${index * 55}ms` }}
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <span className="eyebrow !text-brand-600">{eyebrow}</span>
          <h2 id={`${id}-title`} className="text-display-md mt-1.5 tracking-tight text-ink-900">
            {title}
          </h2>
          {desc && <p className="mt-2 max-w-xs text-[13.5px] leading-relaxed text-pretty text-ink-500">{desc}</p>}
        </div>
        <div className="min-w-0 lg:col-span-8">{children}</div>
      </div>
    </section>
  )
}

function Row({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: ReactNode
  hint?: ReactNode
  htmlFor?: string
  children: ReactNode
  className?: string
}) {
  const Label = htmlFor ? 'label' : 'p'
  return (
    <div className={cn('grid gap-x-6 gap-y-2.5 py-5 sm:grid-cols-[10rem_minmax(0,1fr)] md:grid-cols-[12rem_minmax(0,1fr)]', className)}>
      <div className="flex items-baseline justify-between gap-3 sm:block sm:pt-2">
        <Label htmlFor={htmlFor} className="block text-[13.5px] font-medium text-ink-900">
          {label}
        </Label>
        {hint && <p className="caption text-xs sm:mt-0.5">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

const idleBtn = 'disabled:border-line disabled:text-ink-400 disabled:opacity-70'

function Actions({ children }: { children: ReactNode }) {
  return <div className="flex justify-end gap-2 border-t border-line/70 pt-4">{children}</div>
}

/** 圆润现代进度条 */
function ProgressBar({ value, className, label, barCls = 'bg-brand-fill' }: { value: number; className?: string; label: string; barCls?: string }) {
  const pct = Math.min(100, Math.max(0, value * 100))
  return (
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full bg-ink-100', className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
    >
      <div className={cn('h-full rounded-full transition-all duration-700', barCls)} style={{ width: `${pct}%` }} />
    </div>
  )
}

/** 外观：六套主题（默认 Apple 液态玻璃 + 原有五套经典主题）× 浅色 / 深色 */
function AppearanceSection() {
  const { pref, resolved, meta, setThemePref } = useTheme()
  const word = resolved.mode === 'dark' ? '深色' : '浅色'
  const hint = !pref.modeChosen ? (
    `随主题自动切换（${meta.name}默认为${word}）`
  ) : (
    <>
      {pref.mode === 'system' ? `跟随系统（当前${word}）` : `固定为${word}`}
      <button
        type="button"
        onClick={() => setThemePref({ modeChosen: false })}
        className="mt-1 block text-xs font-medium text-brand-600 hover:underline"
      >
        恢复随主题切换
      </button>
    </>
  )
  return (
    <Section
      id="appearance"
      index={0}
      eyebrow="外观与主题"
      title="外观"
      desc="内置六套主题（默认 Apple 液态玻璃，并完整保留手帐、山野、晴海、暮色、夜航五套经典主题），每套均支持浅色与深色模式。"
    >
      <div className="th-card px-5 sm:px-6">
        <Row label="外观模式" hint={hint}>
          <ModeSwitch className="max-sm:flex max-sm:w-full max-sm:[&>button]:flex-1" />
        </Row>
      </div>
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-ink-600">主题风格（6 套可选）</span>
          <span className="text-xs text-ink-500">
            当前：<span className="font-medium text-ink-900">{meta.name}</span> · {meta.modeNames[resolved.mode]}
          </span>
        </div>
        <ThemePicker />
      </div>
    </Section>
  )
}

function ProfileSection({ user }: { user: Me }) {
  const setUser = useAuth((s) => s.setUser)
  const qc = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const uid = useId()
  const [nickname, setNickname] = useState(user.nickname)
  const [bio, setBio] = useState(user.bio)
  const [email, setEmail] = useState(user.email)
  const dirty = nickname.trim() !== user.nickname || bio.trim() !== user.bio || email.trim() !== user.email

  const avatar = useMutation({
    mutationFn: async (file: File) => {
      const { blob } = await compressImage(file, 512)
      return api.me.avatar(blob)
    },
    onSuccess: ({ avatar_url }) => {
      const cur = useAuth.getState().user
      if (cur) setUser({ ...cur, avatar_url })
      qc.invalidateQueries({ queryKey: ['user', user.username] })
      toast.success('头像已更新')
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const save = useMutation({
    mutationFn: () => api.me.update({ nickname: nickname.trim(), bio: bio.trim(), email: email.trim() }),
    onSuccess: (me) => {
      setUser(me)
      qc.invalidateQueries({ queryKey: ['user', user.username] })
      toast.success('资料已保存')
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  return (
    <Section id="profile" index={1} eyebrow="账号信息" title="个人资料" desc="头像、昵称与简介会展示在你的个人主页与公开旅程上。">
      <form
        className="th-card px-5 pb-5 sm:px-6"
        onSubmit={(e) => {
          e.preventDefault()
          if (!nickname.trim()) return toast.error('昵称不能为空')
          save.mutate()
        }}
      >
        <div className="divide-y divide-line/70">
          <Row label="头像" hint="支持 JPG / PNG / WebP">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={avatar.isPending}
                className="group relative shrink-0 overflow-hidden rounded-full ring-1 ring-line"
                aria-label="更换头像"
              >
                <Avatar user={user} size={60} className="transition-transform duration-500 ease-out group-hover:scale-105" />
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <Camera className="size-4.5" strokeWidth={1.6} />
                </span>
              </button>
              <Button variant="outline" size="sm" loading={avatar.isPending} onClick={() => fileRef.current?.click()}>
                更换头像
              </Button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) avatar.mutate(f)
              }}
            />
          </Row>
          <Row label="用户名" hint="不可修改" htmlFor={`${uid}-u`}>
            <Input
              id={`${uid}-u`}
              value={`@${user.username}`}
              disabled
              className="max-w-md border-transparent bg-ink-100/60 font-num text-ink-600 disabled:opacity-100"
            />
          </Row>
          <Row label="昵称" hint="最多 20 字" htmlFor={`${uid}-n`}>
            <Input
              id={`${uid}-n`}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              placeholder="给自己起个名字"
              className="max-w-md"
            />
          </Row>
          <Row
            label="个人简介"
            hint={
              <>
                <span className="font-num">{bio.length}</span> / <span className="font-num">200</span>
              </>
            }
            htmlFor={`${uid}-b`}
          >
            <Textarea
              id={`${uid}-b`}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={200}
              placeholder="介绍一下自己，喜欢去哪里旅行？"
              className="max-w-md"
            />
          </Row>
          <Row label="邮箱" hint="可用于登录" htmlFor={`${uid}-e`}>
            <Input
              id={`${uid}-e`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              className="max-w-md"
            />
          </Row>
        </div>
        <Actions>
          <Button type="submit" variant={dirty ? 'primary' : 'outline'} className={dirty ? undefined : idleBtn} disabled={!dirty} loading={save.isPending}>
            保存资料
          </Button>
        </Actions>
      </form>
    </Section>
  )
}

function LevelSection({ user }: { user: Me }) {
  const { data: site } = useSite()
  const levels = site?.levels ?? []
  const cur = levels.find((l) => l.level === user.level)
  const next = levels.find((l) => l.level === user.level + 1)
  const nextExp = user.next_level_exp ?? next?.min_exp ?? null
  const base = cur?.min_exp ?? 0
  const progress = nextExp ? (user.exp - base) / Math.max(1, nextExp - base) : 1

  return (
    <Section
      id="level"
      index={2}
      eyebrow="成长体系"
      title="等级与经验"
      desc="记录旅程、上传照片、获得互动都会累积经验；等级越高，附赠存储空间越大。"
    >
      <div className="space-y-5">
        <div className="th-card p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-baseline gap-2">
              <span className="font-num text-num leading-none text-ink-900">{user.exp}</span>
              <span className="text-xs text-ink-500">
                {nextExp ? (
                  <>
                    / <span className="font-num text-base text-ink-700">{nextExp}</span> 经验
                  </>
                ) : (
                  '经验'
                )}
              </span>
            </div>
            <div className="sm:text-right">
              <p className="text-sm font-semibold text-ink-900">
                <span className="font-num text-brand-600">Lv.{user.level}</span> · {user.level_name}
              </p>
              <p className="caption mt-0.5 text-xs">
                {nextExp ? (
                  <>
                    再获得 <span className="font-num font-semibold text-ink-800">{Math.max(0, nextExp - user.exp)}</span> 经验升至{' '}
                    <span className="font-num">Lv.{user.level + 1}</span>
                    {next ? `「${next.name}」` : ''}
                  </>
                ) : (
                  '已达到最高等级'
                )}
              </p>
            </div>
          </div>
          <ProgressBar value={progress} label="升级进度" className="mt-4" />
        </div>

        {levels.length > 0 && (
          <div className="th-card overflow-hidden p-5 sm:p-6">
            <p className="mb-3 text-xs font-semibold text-ink-600">等级配额一览</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line/80 text-left text-xs text-ink-500">
                  <th className="pb-2.5 pr-3 font-medium">等级</th>
                  <th className="px-3 pb-2.5 font-medium">称号</th>
                  <th className="px-3 pb-2.5 text-right font-medium">所需经验</th>
                  <th className="pb-2.5 pl-3 text-right font-medium">存储空间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {levels.map((l) => {
                  const current = l.level === user.level
                  return (
                    <tr key={l.level} className={cn(l.level > user.level ? 'text-ink-500' : 'text-ink-800')}>
                      <td className="py-3 pr-3">
                        <span className={cn('font-num font-semibold', current && 'text-brand-600')}>Lv.{l.level}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={cn('font-medium', current && 'text-ink-900')}>{l.name}</span>
                        {current && (
                          <span className="ml-2 inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-semibold text-brand-600">
                            当前
                          </span>
                        )}
                      </td>
                      <td className="font-num px-3 py-3 text-right">{l.min_exp}</td>
                      <td className="font-num py-3 pl-3 text-right whitespace-nowrap">{tidyBytes(l.quota_mb * 1024 ** 2)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="th-card p-5 sm:p-6">
          <p className="mb-3 text-xs font-semibold text-ink-600">如何获得经验</p>
          <dl className="grid gap-x-8 divide-y divide-line/60 sm:grid-cols-2">
            {expRules.map(([label, n], i) => (
              <div key={label} className={cn('flex items-center justify-between py-2.5 text-sm', i < 2 && 'sm:border-t-0')}>
                <dt className="text-ink-600">{label}</dt>
                <dd className="font-num font-semibold text-brand-600">+{n}</dd>
              </div>
            ))}
          </dl>
          {site && (
            <p className="caption mt-3 text-xs">
              每日最多获得 <span className="font-num font-medium text-ink-800">{site.exp_daily_cap}</span> 经验（被设为精选不受每日上限限制）。
            </p>
          )}
        </div>
      </div>
    </Section>
  )
}

function StorageSection({ user }: { user: Me }) {
  const unlimited = user.storage_quota <= 0
  const ratio = unlimited ? 0 : user.storage_used / user.storage_quota
  const barCls = ratio > 0.9 ? 'bg-red-500' : ratio > 0.75 ? 'bg-amber-500' : 'bg-brand-fill'
  const [used, usedUnit] = tidyBytes(user.storage_used).split(' ')
  return (
    <Section id="storage" index={3} eyebrow="云端配额" title="存储空间" desc="高清照片与 GPS 轨迹文件会计入你的个人存储配额。">
      <div className="th-card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-baseline gap-1.5">
            <span className="font-num text-num leading-none text-ink-900">{used}</span>
            <span className="font-num text-base font-medium text-ink-500">{usedUnit}</span>
          </div>
          <div className="sm:text-right">
            <p className="text-sm font-medium text-ink-900">
              {unlimited ? (
                '不限容量'
              ) : (
                <>
                  共 <span className="font-num">{tidyBytes(user.storage_quota)}</span> · 已用{' '}
                  <span className="font-num">{Math.round(ratio * 100)}%</span>
                </>
              )}
            </p>
            <p className="caption mt-0.5 text-xs">
              {unlimited
                ? '管理员账号不受存储配额限制'
                : ratio > 0.9
                  ? '存储空间即将用尽，升级可解锁更多空间'
                  : '提升账号等级即可获得更大存储配额'}
            </p>
          </div>
        </div>
        {!unlimited && <ProgressBar value={ratio} label="存储空间使用比例" barCls={barCls} className="mt-4" />}
      </div>
    </Section>
  )
}

function PasswordSection() {
  const uid = useId()
  const [form, setForm] = useState({ old: '', next: '', confirm: '' })
  const m = useMutation({
    mutationFn: () => api.me.password({ old_password: form.old, new_password: form.next }),
    onSuccess: () => {
      toast.success('密码已修改', { description: '其他设备上的登录已失效，需要重新登录' })
      setForm({ old: '', next: '', confirm: '' })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (form.next.length < 8 || form.next.length > 64) return toast.error('新密码需为 8–64 位')
    if (form.next !== form.confirm) return toast.error('两次输入的新密码不一致')
    if (form.next === form.old) return toast.error('新密码不能与当前密码相同')
    m.mutate()
  }
  const ready = !!form.old && !!form.next && !!form.confirm
  return (
    <Section id="security" index={4} eyebrow="账号安全" title="修改密码" desc="修改密码后，其他已登录设备将自动下线，需重新验证身份。">
      <form onSubmit={submit} className="th-card px-5 pb-5 sm:px-6">
        <div className="divide-y divide-line/70">
          <Row label="当前密码" htmlFor={`${uid}-o`}>
            <Input
              id={`${uid}-o`}
              type="password"
              value={form.old}
              onChange={(e) => setForm({ ...form, old: e.target.value })}
              autoComplete="current-password"
              className="max-w-md"
            />
          </Row>
          <Row label="新密码" hint="8–64 位字符" htmlFor={`${uid}-n`}>
            <Input
              id={`${uid}-n`}
              type="password"
              value={form.next}
              onChange={(e) => setForm({ ...form, next: e.target.value })}
              autoComplete="new-password"
              className="max-w-md"
            />
          </Row>
          <Row label="确认新密码" htmlFor={`${uid}-c`}>
            <Input
              id={`${uid}-c`}
              type="password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              autoComplete="new-password"
              className="max-w-md"
            />
          </Row>
        </div>
        <Actions>
          <Button type="submit" variant={ready ? 'primary' : 'outline'} className={ready ? undefined : idleBtn} disabled={!ready} loading={m.isPending}>
            修改密码
          </Button>
        </Actions>
      </form>
    </Section>
  )
}

function DeleteAccountSection({ user }: { user: Me }) {
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [ack, setAck] = useState(false)
  const m = useMutation({
    mutationFn: () => api.me.remove(password),
    onSuccess: async () => {
      toast.success('账号已注销，感谢使用')
      await useAuth.getState().logout()
      nav('/', { replace: true })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })
  const close = () => {
    if (m.isPending) return
    setOpen(false)
    setPassword('')
    setAck(false)
  }
  return (
    <Section id="delete" index={5} eyebrow="危险操作" title="注销账号" desc="账号一旦注销将永久删除个人数据且无法恢复，请谨慎操作。">
      <div className="th-card p-5 sm:p-6">
        <p className="text-[13.5px] leading-relaxed text-ink-600">
          仅由你本人编辑的旅程将被永久删除（含照片、轨迹与评论）；有其他共同作者参与的旅程会自动转交给最早加入的协作者；你上传的照片与
          GPS 轨迹将全部清除，点赞、收藏、关注与空间绑定关系也会一并解除。
          <Link to="/legal/privacy" className="ml-1 font-medium text-brand-600 hover:underline">
            详见《隐私政策》
          </Link>
        </p>
        {isAdmin(user) ? (
          <Note tone="ink" label="提示" className="mt-4">
            管理员账号无法直接注销；如需注销，请先由其他管理员移除你的管理权限。
          </Note>
        ) : (
          <div className="mt-5 flex justify-end border-t border-line/70 pt-4">
            <Button variant="danger" onClick={() => setOpen(true)}>
              注销账号
            </Button>
          </div>
        )}
      </div>
      <Modal
        open={open}
        onClose={close}
        title="确认注销账号"
        footer={
          <>
            <Button variant="ghost" disabled={m.isPending} onClick={close}>
              取消
            </Button>
            <Button variant="danger" disabled={!password || !ack} loading={m.isPending} onClick={() => m.mutate()}>
              确认注销
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="请输入登录密码确认身份">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus
            />
          </Field>
          <label className="flex items-start gap-2.5 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={ack}
              onChange={(e) => setAck(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded accent-red-600"
            />
            我已知晓注销后账号与个人数据将无法恢复
          </label>
        </div>
      </Modal>
    </Section>
  )
}

export default function SettingsPage() {
  const user = useAuth((s) => s.user)!
  useEffect(() => {
    void useAuth.getState().refreshMe()
  }, [])
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 md:pt-12 lg:px-8 [font-variant-numeric:lining-nums]">
      <PageHead
        eyebrow="偏好与安全"
        meta={`@${user.username}`}
        title="账号设置"
        dek="自定义站点外观与主题风格，管理个人资料、等级存储配额及账号安全。"
      />

      <nav aria-label="设置快捷导航" className="mt-6 flex flex-wrap gap-1.5 border-b border-line/70 pb-5">
        {sectionIds.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="th-chip h-8 px-3.5 text-xs font-medium"
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="mt-10 space-y-14 md:mt-12 md:space-y-16">
        <AppearanceSection />
        <ProfileSection user={user} />
        <LevelSection user={user} />
        <StorageSection user={user} />
        <PasswordSection />
        <DeleteAccountSection user={user} />
      </div>
    </div>
  )
}
