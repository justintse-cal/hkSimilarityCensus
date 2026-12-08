import { LoaderCircleIcon, RefreshCwIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface LoadingOverlayProps {
  error: string | null
  onRetry: () => void
}

export function LoadingOverlay({ error, onRetry }: LoadingOverlayProps) {
  if (!error) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <LoaderCircleIcon
          className="size-7 animate-spin text-muted-foreground"
          aria-label="Loading census areas"
        />
      </div>
    )
  }

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background/80 p-4 text-center backdrop-blur-sm">
      <p className="text-xs font-medium">Could not load the map data</p>
      <p className="max-w-xs text-[10px] text-destructive">{error}</p>
      <Button size="sm" onClick={onRetry}>
        <RefreshCwIcon className="size-3.5" />
        Retry
      </Button>
    </div>
  )
}
