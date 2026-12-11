'use client'

// GlassPillButton — zero-dependency React 19 Liquid Glass button / link wrapper built on
// Liquid Glass UI's verbatim GlassLayer & GlassSwap (https://liquidglass.onemorethink.dev/docs).
// Preserves the exact 32 / 40 / 48 px row height scale from docs/layout.md.

import { Children, cloneElement, forwardRef, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react'

import type { GlassTempo } from './engine'
import { GlassLayer, GlassSwap, type GlassMaterial, type GlassOptics } from './glass-layer'

export type GlassPillButtonSize = 'sm' | 'md' | 'lg'

export type GlassPillButtonProps = {
  children?: ReactNode
  material?: GlassMaterial
  size?: GlassPillButtonSize
  icon?: ReactNode
  iconPosition?: 'start' | 'end'
  tint?: number
  blur?: number
  pull?: boolean
  swell?: boolean
  optics?: GlassOptics
  asChild?: boolean
  tempo?: GlassTempo
  className?: string
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'>

const sizes: Record<GlassPillButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5',
  md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4',
  lg: 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]',
}

const fallback: Record<GlassMaterial, string> = {
  clear:
    'border border-black/10 bg-white/65 text-neutral-900 shadow-sm backdrop-blur-md dark:border-white/18 dark:bg-white/12 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

export const GlassPillButton = forwardRef<HTMLButtonElement, GlassPillButtonProps>(function GlassPillButton(
  {
    children,
    material = 'clear',
    size = 'md',
    icon,
    iconPosition = 'start',
    tint,
    blur,
    pull = true,
    swell = true,
    optics,
    asChild = false,
    tempo,
    className = '',
    type = 'button',
    ...rest
  },
  ref,
) {
  const own = asChild ? `${(Children.only(children) as ReactElement<{ className?: string }>).props.className ?? ''} ${className}` : className
  const corners = /(^|\s)!?rounded-/.test(own) ? '' : 'rounded-full'
  const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center ${corners} font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${sizes[size]} ${fallback[material]}`

  const content = (label: ReactNode) => (
    <>
      <GlassLayer material={material} tint={tint} blur={blur} pull={pull} swell={swell} optics={optics} />
      {icon && iconPosition === 'start' && <GlassSwap>{icon}</GlassSwap>}
      <GlassSwap>{label}</GlassSwap>
      {icon && iconPosition === 'end' && <GlassSwap>{icon}</GlassSwap>}
    </>
  )

  if (asChild) {
    const child = Children.only(children) as ReactElement<{ className?: string; children?: ReactNode }>
    return cloneElement(
      child,
      {
        ...rest,
        'data-glass-host': '',
        'data-glass-tempo': tempo,
        className: `${classes} ${child.props.className ?? ''} ${className}`,
      } as Record<string, unknown>,
      content(child.props.children),
    )
  }

  return (
    <button ref={ref} data-glass-host="" data-glass-tempo={tempo} type={type} className={`${classes} ${className}`} {...rest}>
      {content(children)}
    </button>
  )
})

export default GlassPillButton
