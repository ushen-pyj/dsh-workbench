import { h } from '../../../../../shared/client/react.js'

export function SshIcon({ size }) {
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
      key: 'top',
      x: 1.8, y: 2, width: 12.4, height: 4.6, rx: 1.4,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.35,
    }),
    h('circle', { key: 'd1', cx: 4.2, cy: 4.3, r: 0.75, fill: 'currentColor' }),
    h('path', {
      key: 'l1',
      d: 'M7 4.3 H11.8',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round',
    }),
    h('rect', {
      key: 'bot',
      x: 1.8, y: 8.6, width: 12.4, height: 5.4, rx: 1.4,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.35,
    }),
    h('path', {
      key: 'pr',
      d: 'M4.2 10.4 L5.9 11.3 L4.2 12.2 M7.2 12.2 H10.8',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.25,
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

export function SpinnerSvg({ size = 14, className = 'sshb-spinner' }) {
  return h('svg', {
    className,
    viewBox: '0 0 16 16',
    width: size,
    height: size,
    fill: 'none',
    'aria-hidden': true,
  }, [
    h('circle', {
      key: 't',
      className: 'sshb-spinner-track',
      cx: 8,
      cy: 8,
      r: 6,
      strokeWidth: 1.8,
    }),
    h('path', {
      key: 'a',
      className: 'sshb-spinner-arc',
      d: 'M8 2a6 6 0 0 1 6 6',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
    }),
  ])
}

export function SshLoader({ size = 56, iconSize = 24 }) {
  return h('div', {
    className: 'sshb-loader-badge',
    style: { width: `${size}px`, height: `${size}px` },
    role: 'status',
    'aria-hidden': true,
  }, [
    h('svg', {
      key: 'ring',
      className: 'sshb-loader-ring',
      viewBox: '0 0 48 48',
      width: size,
      height: size,
      fill: 'none',
    }, [
      h('circle', {
        key: 'track',
        className: 'sshb-loader-track',
        cx: 24,
        cy: 24,
        r: 21,
        strokeWidth: 2.2,
      }),
      h('circle', {
        key: 'arc',
        className: 'sshb-loader-arc',
        cx: 24,
        cy: 24,
        r: 21,
        strokeWidth: 2.4,
        strokeLinecap: 'round',
        strokeDasharray: '42 96',
      }),
    ]),
    h('span', { key: 'ic', className: 'sshb-loader-icon' }, [
      h(SshIcon, { key: 'w', size: iconSize }),
    ]),
  ])
}
