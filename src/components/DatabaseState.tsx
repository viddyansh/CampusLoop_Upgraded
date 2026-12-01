import { AlertCircle, LoaderCircle, PackageOpen, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'

type DatabaseStateProps = {
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
}

export default function DatabaseState({
  loading = false,
  error,
  onRetry,
  emptyTitle = 'No items listed yet. Be the first to list something on CampusLoop!',
  emptyDescription = 'Listings added by students will appear here.',
  emptyAction,
}: DatabaseStateProps) {
  if (loading) {
    return (
      <div className="market-empty database-state" role="status" aria-live="polite">
        <LoaderCircle size={30} className="database-spinner" />
        <h2>Loading CampusLoop data</h2>
        <p>Connecting to the marketplace…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="market-empty database-state" role="alert">
        <AlertCircle size={30} />
        <h2>We couldn’t load this data</h2>
        <p>{error}</p>
        {onRetry && <button className="button button-dark" type="button" onClick={onRetry}><RefreshCw size={15} /> Try again</button>}
      </div>
    )
  }

  return (
    <div className="market-empty database-state">
      <PackageOpen size={30} />
      <h2>{emptyTitle}</h2>
      <p>{emptyDescription}</p>
      {emptyAction}
    </div>
  )
}
