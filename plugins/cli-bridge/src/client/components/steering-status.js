import { h } from '../../../../../shared/client/react.js'

export function SteeringStatus({ useProjection, useSession, t }) {
  const inbox = useProjection('inbox')
  const running = useSession((session) => session.running)
  const pending = inbox?.['next-step']?.some((message) => message.source.kind === 'user')

  return h('div', { className: 'clib-steering-status', role: 'status' },
    pending ? t(running ? 'steeringWaitingForStep' : 'steeringWaitingForSession') : null)
}
