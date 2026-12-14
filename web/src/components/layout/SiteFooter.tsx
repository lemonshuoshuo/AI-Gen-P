import { Link } from 'react-router'
import { Compass } from 'lucide-react'
import { useSite } from '@/hooks/useSite'
import { cn } from '@/lib/cn'

const linkCls = 'inline-flex h-9 items-center transition-colors duration-200 hover:text-ink-900 md:h-auto'

/**
 * 页脚：简约克制的 Apple 风格底栏（移除占据底部的巨型 14vw 水印字标），
 * 完整保留用户协议、隐私政策、ICP 备案与公安联网备案链接。
 */
export function SiteFooter({ className, compact }: { className?: string; compact?: boolean }) {
  const { data: site } = useSite()
  const icp = site?.icp_beian?.trim() ?? ''
  const police = site?.police_beian?.trim() ?? ''
  const policeCode = police.match(/\d{6,}/)?.[0]
  const policeUrl = policeCode ? `https://beian.mps.gov.cn/#/query/webSearch?code=${policeCode}` : 'https://beian.mps.gov.cn/'
  const name = site?.name || 'TripHub'
  const year = new Date().getFullYear()

  const legal = (
    <>
      <Link to="/legal/terms" className={linkCls}>
        用户协议
      </Link>
      <Link to="/legal/privacy" className={linkCls}>
        隐私政策
      </Link>
    </>
  )
  const beian = (icp || police) && (
    <>
      {icp && (
        <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer" className={linkCls}>
          {icp}
        </a>
      )}
      {police && (
        <a href={policeUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>
          {police}
        </a>
      )}
    </>
  )

  if (compact)
    return (
      <footer className={cn('w-full space-y-1.5 text-center text-xs text-ink-400', className)}>
        <p className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">{legal}</p>
        {beian && <p className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">{beian}</p>}
        <p>
          <span className="font-num">© {year}</span> {name}
        </p>
      </footer>
    )

  return (
    <footer className={cn('mx-auto mt-12 w-full max-w-7xl px-4 sm:px-6 lg:px-8', className)}>
      <div className="flex flex-col gap-6 border-t border-line/80 py-8 text-[13px] md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-700"
          >
            <Compass className="size-3.5" strokeWidth={1.8} />
          </span>
          <div>
            <p className="font-medium text-ink-900">{name} · 旅迹</p>
            <p className="text-xs text-ink-500">记录每一次出发，把走过的地方都点亮。</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-500">
          <nav aria-label="站点信息" className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {legal}
            {beian}
          </nav>
          <span className="font-num text-ink-400">© {year} {name}</span>
        </div>
      </div>
    </footer>
  )
}
