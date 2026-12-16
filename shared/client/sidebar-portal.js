import { React } from './react.js'

// DSH scrolls the navigation away first, then hands scrolling to the list.
// Siblings of the list would scroll away with the navigation.
export function useSidebarPortal(attribute, className) {
  const [mountNode, setMountNode] = React.useState(null)

  React.useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return

    const host = document.createElement('div')
    host.className = className
    host.setAttribute(attribute, 'true')
    host.setAttribute('data-workbench-sidebar', '')

    const ensureMounted = () => {
      const list = document.querySelector('[data-sidebar-list-area]')
      // Older shells only expose the workspace region.
      const target = list ?? document.querySelector('[class*="regionArea"]')
      // DSH empties the list in rail mode and replaces its tree on search
      // or grouping changes. Keep both bridges after the new native tree.
      const tree = list?.querySelector(':scope > :not([data-workbench-sidebar])')
      if (!target || (list && !tree)) {
        host.remove()
        return
      }
      if (host.parentNode !== target || (tree && (host.compareDocumentPosition(tree) & Node.DOCUMENT_POSITION_FOLLOWING))) {
        target.appendChild(host)
      }
    }

    ensureMounted()
    setMountNode(host)
    const observer = typeof MutationObserver === 'function' ? new MutationObserver(ensureMounted) : null
    observer?.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer?.disconnect()
      host.remove()
    }
  }, [attribute, className])

  return mountNode
}
