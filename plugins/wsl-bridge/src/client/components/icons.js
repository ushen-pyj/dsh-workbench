import { h } from '../../../../../shared/client/react.js'

export function WslIcon({ size }) {
  const edge = Number.isFinite(size) && size > 0 ? size : 16
  return h('svg', {
    viewBox: '0 0 16 16',
    width: edge,
    height: edge,
    'aria-hidden': true,
    focusable: 'false',
    style: { display: 'block' },
  }, [
    h('rect', {
      key: 'a',
      x: 1.5, y: 2.2, width: 13, height: 11.6, rx: 2.6,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
    }),
    h('path', {
      key: 'b',
      d: 'M4.4 6.2 L6.8 8 L4.4 9.8 M7.8 9.8 H11.4',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }),
  ])
}

export function FolderSvg({ color, size = 15 }) {
  return h('svg', {
    viewBox: '0 0 16 16',
    width: size,
    height: size,
    'aria-hidden': true,
    style: { flex: 'none', color: color ?? 'currentColor' },
  }, [
    h('path', {
      key: 'p',
      d: 'M1.8 4.2A1.4 1.4 0 0 1 3.2 2.8h3.1c.4 0 .78.18 1.04.48l.72.84c.14.16.34.26.56.26h4.18A1.4 1.4 0 0 1 14.2 5.78v6.02a1.4 1.4 0 0 1-1.4 1.4H3.2a1.4 1.4 0 0 1-1.4-1.4V4.2Z',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.35, strokeLinejoin: 'round',
    }),
  ])
}
