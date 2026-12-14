import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Globe2, Heart, MapPin, Route } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '@/api'
import { Note } from '@/components/editorial'
import { Logo } from '@/components/layout/AppLayout'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { Markdown } from '@/components/Markdown'
import { Button, Field, Input, LoadError, Modal, Spinner } from '@/components/ui'
import { useSite } from '@/hooks/useSite'
import { cn } from '@/lib/cn'
import { useAuth } from '@/stores/auth'
import { ThemeToggle } from '@/theme/ThemeControls'

type LegalDoc = 'terms' | 'privacy'
const legalTitle: Record<LegalDoc, string> = { terms: '用户协议', privacy: '隐私政策' }

function LegalModal({ doc, onClose }: { doc: LegalDoc | null; onClose: () => void }) {
  const q = useQuery({ queryKey: ['legal', doc], queryFn: () => api.legal(doc!), enabled: !!doc, staleTime: 10 * 60_000 })
  const spinner = (
    <div className="flex justify-center py-10">
      <Spinner />
    </div>
  )
  return (
    <Modal open={!!doc} onClose={onClose} title={doc ? legalTitle[doc] : ''} wide>
      {q.isLoading ? (
        spinner
      ) : q.isError ? (
        <LoadError className="py-8" error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="prose-trip text-sm text-ink-700">
          <Markdown fallback={spinner}>{q.data?.content ?? ''}</Markdown>
        </div>
      )}
    </Modal>
  )
}

const highlights = [
  { icon: Route, label: '路线对照' },
  { icon: MapPin, label: '真实避雷' },
  { icon: Globe2, label: '3D 足迹' },
  { icon: Heart, label: '共享空间' },
]

export default function LoginPage() {
  const isRegister = useLocation().pathname === '/register'
  const [params] = useSearchParams()
  const next = params.get('next') || '/'
  const nav = useNavigate()
  const loginWith = useAuth((s) => s.loginWith)
  const { data: site } = useSite()
  const [form, setForm] = useState({ account: '', username: '', email: '', password: '', password2: '', nickname: '' })
  const [loading, setLoading] = useState(false)
  const [agree, setAgree] = useState(false)
  const [legal, setLegal] = useState<LegalDoc | null>(null)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isRegister) {
      if (!/^[A-Za-z0-9_]{3,20}$/.test(form.username)) return toast.error('用户名需为 3-20 位字母、数字或下划线')
      if (form.password.length < 8 || form.password.length > 64) return toast.error('密码需为 8–64 位')
      if (form.password !== form.password2) return toast.error('两次输入的密码不一致')
      if (!agree) return toast.error('请先阅读并同意用户协议和隐私政策')
    }
    setLoading(true)
    try {
      const r = isRegister
        ? await api.auth.register({
            username: form.username,
            password: form.password,
            email: form.email || undefined,
            nickname: form.nickname || undefined,
            agree_terms: true,
          })
        : await api.auth.login({ account: form.account, password: form.password })
      loginWith(r)
      toast.success(isRegister ? '注册成功，欢迎来到 TripHub！' : `欢迎回来，${r.user.nickname || r.user.username}`)
      nav(next, { replace: true })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const nextSuffix = next !== '/' ? `?next=${encodeURIComponent(next)}` : ''

  return (
    <div
      className="relative flex min-h-svh flex-col justify-between px-4 py-6 sm:px-6"
      style={{
        backgroundImage:
          'radial-gradient(65% 45% at 50% 0%, color-mix(in oklab, var(--color-brand-400) 14%, transparent), transparent 72%)',
      }}
    >
      {/* 顶栏：品牌标识 + 返回首页与主题切换 */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle className="size-9" />
          <Link
            to="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-ink-600 transition-colors hover:bg-ink-900/[0.05] hover:text-ink-900"
          >
            <ArrowLeft className="size-3.5" strokeWidth={1.8} />
            先逛逛
          </Link>
        </div>
      </header>

      {/* 主体：居中 Apple 认证卡片 */}
      <main className="mx-auto my-8 w-full max-w-[26.5rem]">
        <div className="th-card animate-slide-up p-6 sm:p-8">
          {/* 登录 / 注册 胶囊切换 */}
          <div className="th-seg mb-6 flex w-full p-1">
            <Link
              to={`/login${nextSuffix}`}
              className={cn(
                'th-seg-item flex-1 py-1.5 text-center text-[13px] font-medium',
                !isRegister && 'is-selected',
              )}
              aria-current={!isRegister ? 'page' : undefined}
            >
              登录账号
            </Link>
            <Link
              to={`/register${nextSuffix}`}
              className={cn(
                'th-seg-item flex-1 py-1.5 text-center text-[13px] font-medium',
                isRegister && 'is-selected',
              )}
              aria-current={isRegister ? 'page' : undefined}
            >
              创建账号
            </Link>
          </div>

          <div className="text-center">
            <h1 className="text-display-md tracking-tight text-ink-900">
              {isRegister ? '开启你的旅行手记' : '欢迎回来'}
            </h1>
            <p className="mt-1.5 text-[13.5px] text-ink-500">
              {isRegister ? '创建一个账号，记录并点亮走过的每一座城' : `登录 ${site?.name || 'TripHub'}，继续规划与记录旅程`}
            </p>
          </div>

          {isRegister && site && !site.registration_open ? (
            <Note tone="amber" label="提示" className="mt-6">
              站点暂时关闭了新用户注册，请稍后再试。
            </Note>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              {isRegister ? (
                <>
                  <Field label="用户名" hint="3-20 位字母、数字或下划线，注册后不可修改">
                    <Input value={form.username} onChange={set('username')} autoComplete="username" required autoFocus className="h-11" />
                  </Field>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <Field label="昵称（可选）">
                      <Input value={form.nickname} onChange={set('nickname')} maxLength={20} className="h-11" />
                    </Field>
                    <Field label="邮箱（可选）">
                      <Input type="email" value={form.email} onChange={set('email')} autoComplete="email" className="h-11" />
                    </Field>
                  </div>
                  <Field label="密码" hint="8–64 位字符">
                    <Input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" required className="h-11" />
                  </Field>
                  <Field label="确认密码">
                    <Input type="password" value={form.password2} onChange={set('password2')} autoComplete="new-password" required className="h-11" />
                  </Field>
                  <div className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-ink-600">
                    <input
                      id="agree-terms"
                      type="checkbox"
                      checked={agree}
                      onChange={(e) => setAgree(e.target.checked)}
                      className="mt-0.5 size-4 shrink-0 rounded accent-brand-500"
                    />
                    <span>
                      <label htmlFor="agree-terms">我已阅读并同意</label>
                      <button
                        type="button"
                        onClick={() => setLegal('terms')}
                        className="mx-0.5 font-medium text-brand-600 hover:underline"
                      >
                        《用户协议》
                      </button>
                      与
                      <button
                        type="button"
                        onClick={() => setLegal('privacy')}
                        className="mx-0.5 font-medium text-brand-600 hover:underline"
                      >
                        《隐私政策》
                      </button>
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <Field label="用户名或邮箱">
                    <Input value={form.account} onChange={set('account')} autoComplete="username" required autoFocus className="h-11" />
                  </Field>
                  <Field label="密码">
                    <Input type="password" value={form.password} onChange={set('password')} autoComplete="current-password" required className="h-11" />
                  </Field>
                </>
              )}
              <div className="pt-2">
                <Button type="submit" block size="lg" loading={loading}>
                  {isRegister ? '立即注册' : '登录'}
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* 底部四枚轻量特性胶囊 */}
        <ul className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {highlights.map((h) => {
            const Icon = h.icon
            return (
              <li
                key={h.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-surface/60 px-3 py-1 text-xs text-ink-500 backdrop-blur-md"
              >
                <Icon className="size-3.5 text-brand-500" strokeWidth={1.75} />
                {h.label}
              </li>
            )
          })}
        </ul>
      </main>

      <SiteFooter compact />
      <LegalModal doc={legal} onClose={() => setLegal(null)} />
    </div>
  )
}
