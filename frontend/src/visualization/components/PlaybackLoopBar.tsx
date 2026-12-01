/**
 * Per-pane capture replay & PlaybackGroup transport bar (C2-C, C2-H).
 */

interface PlaybackLoopBarProps {
  readonly paneId: string;
  readonly isCaptureSource: boolean;
  readonly paused: boolean;
  readonly loop: boolean;
  readonly speed: number;
  readonly groupId: string | null;
  readonly positionSeconds: number;
  readonly durationSeconds: number;
  readonly availableGroups: readonly string[];
  readonly onTogglePause: () => void;
  readonly onRestart: () => void;
  readonly onSeek: (atSeconds: number) => void;
  readonly onToggleLoop: (loop: boolean) => void;
  readonly onSpeedChange: (speed: number) => void;
  readonly onGroupChange: (groupId: string | null) => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4];

export function PlaybackLoopBar({
  paneId,
  isCaptureSource,
  paused,
  loop,
  speed,
  groupId,
  positionSeconds,
  durationSeconds,
  availableGroups,
  onTogglePause,
  onRestart,
  onSeek,
  onToggleLoop,
  onSpeedChange,
  onGroupChange,
}: Readonly<PlaybackLoopBarProps>) {
  return (
    <div className="viz-playback-bar" data-testid={`pane-playback-${paneId}`}>
      <button
        type="button"
        data-testid={`pane-pause-${paneId}`}
        onClick={onTogglePause}
      >
        {paused ? "Resume" : "Pause"}
      </button>

      {isCaptureSource && (
        <>
          <button
            type="button"
            data-testid={`pane-restart-${paneId}`}
            onClick={onRestart}
          >
            Restart
          </button>

          <label className="viz-inline-check">
            <input
              type="checkbox"
              checked={loop}
              onChange={(ev) => {
                onToggleLoop(ev.target.checked);
              }}
            />
            <span>Loop</span>
          </label>

          <select
            aria-label="Replay speed"
            data-testid={`pane-speed-${paneId}`}
            value={String(speed)}
            onChange={(ev) => {
              onSpeedChange(Number(ev.target.value));
            }}
          >
            {SPEED_OPTIONS.map((s) => (
              <option key={s} value={String(s)}>
                {String(s)}×
              </option>
            ))}
          </select>

          <select
            aria-label="Playback group"
            data-testid={`pane-group-${paneId}`}
            value={groupId ?? ""}
            onChange={(ev) => {
              onGroupChange(ev.target.value === "" ? null : ev.target.value);
            }}
          >
            <option value="">Independent</option>
            <option value="group-alpha">Link: group-alpha</option>
            {availableGroups
              .filter((g) => g !== "group-alpha")
              .map((g) => (
                <option key={g} value={g}>
                  Link: {g}
                </option>
              ))}
          </select>

          <input
            type="range"
            aria-label="Scrub replay position"
            data-testid={`pane-scrub-${paneId}`}
            min={0}
            max={Math.max(0.1, durationSeconds)}
            step={0.1}
            value={Math.min(
              Math.max(0, positionSeconds),
              Math.max(0.1, durationSeconds),
            )}
            onChange={(ev) => {
              onSeek(Number(ev.target.value));
            }}
          />
          <span className="muted">{positionSeconds.toFixed(1)}s</span>
        </>
      )}
    </div>
  );
}
