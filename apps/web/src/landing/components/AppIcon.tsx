import { motion } from 'motion/react'
import type { CatalogApp } from '../data/catalog'

/** Ícono de app estilo celular: forma redondeada, color propio, brillo superior y trazo blanco. */
export function AppIcon({ app, size = 64, layoutId, dim = false }: { app: CatalogApp; size?: number; layoutId?: string; dim?: boolean }) {
  return (
    <motion.span layoutId={layoutId} aria-hidden
      className="relative grid shrink-0 place-items-center overflow-hidden"
      style={{
        width: size, height: size, borderRadius: size * 0.28,
        background: dim ? '#e4e4ee' : app.color,
        boxShadow: dim ? 'none' : `0 ${size * 0.12}px ${size * 0.3}px ${app.color}55, inset 0 -${size * 0.06}px 0 rgb(0 0 0 / .12)`,
      }}>
      <span className="absolute inset-x-0 top-0 h-1/2" style={{ background: 'linear-gradient(rgb(255 255 255 / .28), transparent)' }} />
      <svg viewBox="0 0 24 24" width={size * 0.5} height={size * 0.5} className="relative">
        <path d={app.icon} fill="none" stroke={dim ? '#8a8aa0' : '#fff'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </motion.span>
  )
}
