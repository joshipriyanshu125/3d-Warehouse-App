import { Maximize2, Minimize2, RotateCcw, Tag, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSceneStore } from '@/stores/scene';
import { zoomScene } from '@/scene/sceneControls';

interface SceneToolbarProps {
  focusMode?: boolean;
  onToggleFocus?: () => void;
  className?: string;
  compact?: boolean;
  vertical?: boolean;
}

const buttonClass =
  'flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30';

export function SceneToolbar({
  focusMode = false,
  onToggleFocus,
  className,
  compact = false,
  vertical = false,
}: SceneToolbarProps) {
  const labelsVisible = useSceneStore((state) => state.labelsVisible);
  const toggleLabels = useSceneStore((state) => state.toggleLabels);
  const requestReset = useSceneStore((state) => state.requestReset);

  return (
    <div
      className={cn(
        'pointer-events-auto flex items-center gap-0.5 rounded-xl bg-white p-1 shadow-[0_12px_30px_-20px_rgba(15,42,80,0.45)] ring-1 ring-white/70',
        vertical && 'flex-col',
        className
      )}
    >
      <button type="button" className={buttonClass} onClick={() => zoomScene(3)} title="Zoom in">
        <ZoomIn className="h-4 w-4" />
        <span className="sr-only">Zoom in</span>
      </button>
      <button type="button" className={buttonClass} onClick={() => zoomScene(-3)} title="Zoom out">
        <ZoomOut className="h-4 w-4" />
        <span className="sr-only">Zoom out</span>
      </button>
      <button type="button" className={buttonClass} onClick={requestReset} title="Reset yard view">
        <RotateCcw className="h-4 w-4" />
        <span className="sr-only">Reset view</span>
      </button>
      <button
        type="button"
        onClick={toggleLabels}
        className={cn(
          buttonClass,
          labelsVisible && 'bg-brand-50 text-brand-600 hover:bg-brand-100 hover:text-brand-700'
        )}
        title={labelsVisible ? 'Hide yard labels' : 'Show yard labels'}
        aria-pressed={labelsVisible}
      >
        <Tag className="h-4 w-4" />
        <span className="sr-only">Toggle labels</span>
      </button>
      {onToggleFocus ? (
        <button
          type="button"
          onClick={onToggleFocus}
          className={cn(buttonClass, focusMode && 'bg-brand-50 text-brand-600')}
          title={focusMode ? 'Show dashboard panels' : 'Expand the yard'}
          aria-pressed={focusMode}
        >
          {focusMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          <span className="sr-only">{focusMode ? 'Exit focus mode' : 'Focus mode'}</span>
        </button>
      ) : null}
      {!compact && !vertical ? (
        <>
          <span className="mx-0.5 h-5 w-px bg-ink-200/70" />
          <span className="flex items-center gap-1.5 px-1.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-emerald-400" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </span>
            <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">
              Live
            </span>
          </span>
        </>
      ) : null}
    </div>
  );
}
