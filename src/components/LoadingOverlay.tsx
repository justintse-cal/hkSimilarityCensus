import { LoaderCircleIcon, RefreshCwIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatBytes } from '@/lib/format'
import type { LoadProgress } from '@/lib/data'

interface LoadingOverlayProps {
  progress: LoadProgress
  error: string | null
  onRetry: () => void
}

export function LoadingOverlay({ progress, error, onRetry }: LoadingOverlayProps) {
  const percent = progress.total > 0 ? Math.min(100, (progress.loaded / progress.total) * 100) : null

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {error ? null : <LoaderCircleIcon className="size-4 animate-spin" />}
            {error ? 'Could not load the map data' : 'Loading census areas'}
          </CardTitle>
          <CardDescription>
            {error ? 'Check your connection and try again.' : '211 STPUG polygons · 205 attributes'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {error ? (
            <>
              <p className="text-xs text-destructive">{error}</p>
              <Button size="sm" className="w-full" onClick={onRetry}>
                <RefreshCwIcon className="size-3.5" />
                Retry
              </Button>
            </>
          ) : (
            <>
              <Progress value={percent === null ? null : percent} />
              <div className="flex items-center justify-between text-[10px] tabular-nums text-muted-foreground">
                <span>{percent === null ? 'Downloading…' : `${Math.round(percent)}%`}</span>
                <span>
                  {formatBytes(progress.loaded)}
                  {progress.total > 0 ? ` / ${formatBytes(progress.total)}` : ''}
                </span>
              </div>
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                Full-resolution snapshot (17.4 MB). It is cached by the browser after the first
                load.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
