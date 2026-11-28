import { useEffect, useRef, useState } from "react";
import type { LrSection } from "../../../lib/attempts/lr-exam";
import {
  createAudioPreloader,
  type AudioPreloader,
} from "../../../lib/attempts/audio-preload";

interface Props {
  sections: LrSection[];
  real: boolean;
  /** Section đang xem. Practice phát theo section này; Real Test phát lần lượt, không phụ thuộc. */
  viewing: number;
  saved?: { section: number; pos: number };
  onProgress: (audio: { section: number; pos: number }) => void;
  volume: number;
  setVolume: (v: number) => void;
  speed: string;
  setSpeed: (v: string) => void;
  stopped?: boolean;
}

/** Vị trí nghe được ghi vào nháp sau mỗi ngần này giây. */
const SAVE_EVERY = 5;
/** Section đang nghe chưa đủ đệm sau ngần này vẫn bắt đầu tải trước các section khác. */
const PRELOAD_FALLBACK_MS = 8000;

const time = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const SPEEDS = ["0.75", "1", "1.25", "1.5"];

export default function ListeningPlayer(props: Props) {
  const { sections, real, saved } = props;
  const audio = useRef<HTMLAudioElement>(null);
  const [preloader, setPreloader] = useState<AudioPreloader | null>(null);
  const [realIndex, setRealIndex] = useState(() =>
    Math.max(
      0,
      sections.findIndex((s) => s.orderNo === saved?.section),
    ),
  );
  const index = real ? realIndex : props.viewing;
  const section = sections[index];
  const [source, setSource] = useState<{ index: number; url: string }>();
  const [pos, setPos] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);
  const resume = useRef(saved);
  const reported = useRef(0);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const created = createAudioPreloader(sections.map((s) => s.audioUrl));
    setPreloader(created);
    return () => created.dispose();
  }, [sections]);

  // Chọn nguồn một lần khi đổi section: file tải xong giữa chừng không làm đổi src đang phát.
  useEffect(() => {
    if (!preloader) return;
    let current = true;
    setError(false);
    setPos(0);
    setDuration(0);
    setSource(undefined);
    void preloader.restored.then(() => {
      const url = preloader.source(index);
      if (current && url) setSource({ index, url });
    });
    const fallback = window.setTimeout(
      () => void preloader.preloadOthers(index),
      PRELOAD_FALLBACK_MS,
    );
    return () => {
      current = false;
      window.clearTimeout(fallback);
    };
  }, [preloader, index]);

  function play() {
    audio.current
      ?.play()
      .then(() => setBlocked(false))
      .catch(() => setBlocked(true));
  }
  function report() {
    const element = audio.current;
    if (!element || !section) return;
    reported.current = element.currentTime;
    live.current.onProgress({
      section: section.orderNo,
      pos: Math.floor(element.currentTime),
    });
  }
  function loaded() {
    const element = audio.current!;
    setDuration(element.duration);
    element.volume = props.volume / 100;
    element.playbackRate = real ? 1 : Number(props.speed);
    const from = resume.current;
    resume.current = undefined;
    if (from?.section === section.orderNo && from.pos > 0) {
      // Real Test: audio cuối đã nghe hết thì không phát lại.
      if (
        real &&
        index === sections.length - 1 &&
        from.pos >= Math.floor(element.duration)
      ) {
        setDone(true);
        setPos(element.duration);
        return;
      }
      element.currentTime = Math.min(from.pos, element.duration);
    }
    if (real && !done && !props.stopped) play();
  }
  function ended() {
    report();
    if (!real) return;
    if (index < sections.length - 1) setRealIndex(index + 1);
    else setDone(true);
  }

  useEffect(() => {
    if (props.stopped) audio.current?.pause();
  }, [props.stopped]);
  useEffect(() => {
    if (audio.current) audio.current.volume = props.volume / 100;
  }, [props.volume]);
  useEffect(() => {
    if (audio.current)
      audio.current.playbackRate = real ? 1 : Number(props.speed);
  }, [props.speed, real]);

  const seek = (to: number) => {
    const element = audio.current;
    if (!element || !duration) return;
    element.currentTime = Math.max(0, Math.min(duration, to));
    setPos(element.currentTime);
  };
  const round =
    "flex cursor-pointer items-center justify-center rounded-full border-[1.5px] border-solid border-[var(--lr-line)] bg-[var(--lr-card)] text-[var(--lr-ink)]";
  const icon = (d: string) => (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
  const clock = (
    <div className="flex justify-between text-[13px] tabular-nums text-[var(--lr-muted)]">
      <span>{time(pos)}</span>
      <span>{duration ? time(duration) : "--:--"}</span>
    </div>
  );

  return (
    <section
      aria-label="Trình phát audio"
      className="box-border border-0 border-b-[1.5px] border-solid border-[var(--lr-line)] bg-[var(--lr-card)] px-8 py-4"
    >
      <audio
        ref={audio}
        src={source?.index === index ? source.url : undefined}
        preload="auto"
        onLoadedMetadata={loaded}
        onCanPlayThrough={() => void preloader?.preloadOthers(index)}
        onTimeUpdate={(e) => {
          const now = e.currentTarget.currentTime;
          setPos(now);
          if (Math.abs(now - reported.current) >= SAVE_EVERY) report();
        }}
        onPlay={() => setPlaying(true)}
        onPause={(e) => {
          setPlaying(false);
          report();
          // Real Test không có nút dừng: bị dừng từ phím media thì cho phát tiếp.
          if (real && !e.currentTarget.ended && !live.current.stopped)
            setBlocked(true);
        }}
        onEnded={ended}
        onError={() => source && setError(true)}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="min-w-0 flex-[0_1_220px]">
          <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--lr-muted)]">
            Section {section?.orderNo}
          </div>
          <div className="text-base font-bold">{section?.title}</div>
        </div>
        {!section?.audioUrl ? (
          <div className="flex-[1_1_260px] text-sm text-[var(--lr-muted)]">
            Section này chưa có audio.
          </div>
        ) : real ? (
          <>
            <span className="inline-flex h-[30px] items-center gap-2 whitespace-nowrap rounded-full bg-[var(--lr-chip-bg)] px-3 text-[13px] font-semibold text-[var(--lr-chip-fg)]">
              {icon("M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6")}
              Audio tự phát, chỉ nghe một lần
            </span>
            <div className="flex min-w-[200px] flex-[1_1_260px] flex-col gap-1">
              <div
                role="progressbar"
                aria-label="Tiến độ audio"
                aria-valuemin={0}
                aria-valuemax={Math.floor(duration)}
                aria-valuenow={Math.floor(pos)}
                className="box-border h-2 overflow-hidden rounded border border-solid border-[var(--lr-line)] bg-[var(--lr-soft)]"
              >
                <div
                  className="h-full bg-[var(--lr-chip-fg)]"
                  style={{ width: duration ? `${(100 * pos) / duration}%` : 0 }}
                />
              </div>
              {clock}
            </div>
            {done ? (
              <span role="status" className="text-sm font-semibold">
                Đã phát hết audio.
              </span>
            ) : blocked ? (
              <button
                type="button"
                onClick={play}
                className="lr-field cursor-pointer font-semibold"
              >
                Bấm để phát audio
              </button>
            ) : null}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Lùi 5 giây"
                onClick={() => seek(pos - 5)}
                className={round + " h-11 w-11"}
              >
                {icon("M4 12a8 8 0 1 0 3-6.2M4 4v4h4M10 10v4h2")}
              </button>
              <button
                type="button"
                aria-label={playing ? "Tạm dừng" : "Phát"}
                onClick={() => (playing ? audio.current?.pause() : play())}
                className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--lr-play-bg)] text-[var(--lr-play-fg)]"
              >
                {icon(playing ? "M8 5v14M16 5v14" : "M8 5l11 7-11 7z")}
              </button>
              <button
                type="button"
                aria-label="Tiến 5 giây"
                onClick={() => seek(pos + 5)}
                className={round + " h-11 w-11"}
              >
                {icon("M20 12a8 8 0 1 1-3-6.2M20 4v4h-4M10 10v4h2")}
              </button>
            </div>
            <div className="flex min-w-[200px] flex-[1_1_260px] flex-col gap-0.5">
              <input
                type="range"
                min={0}
                max={Math.floor(duration)}
                value={Math.floor(pos)}
                aria-label="Vị trí audio"
                aria-valuetext={time(pos)}
                onChange={(e) => seek(Number(e.target.value))}
                className="m-0 w-full"
              />
              {clock}
            </div>
            <div
              role="group"
              aria-label="Tốc độ phát"
              className="inline-flex gap-0.5 rounded-[10px] bg-[var(--lr-soft)] p-[3px]"
            >
              {SPEEDS.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={props.speed === value}
                  onClick={() => props.setSpeed(value)}
                  className="box-border h-9 min-w-[52px] cursor-pointer rounded-lg px-2.5 text-[13px] font-semibold text-[var(--lr-ink)]"
                  style={{
                    background:
                      props.speed === value ? "var(--lr-card)" : "transparent",
                    border:
                      "1.5px solid " +
                      (props.speed === value
                        ? "var(--lr-line)"
                        : "transparent"),
                  }}
                >
                  {value}×
                </button>
              ))}
            </div>
          </>
        )}
        <label className="flex items-center gap-2 text-[13px] text-[var(--lr-muted)]">
          {icon("M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6")}
          <span className="sr-only">Âm lượng</span>
          <input
            type="range"
            min={0}
            max={100}
            value={props.volume}
            onChange={(e) => props.setVolume(Number(e.target.value))}
            className="m-0 w-24"
          />
        </label>
      </div>
      {error && (
        <div
          role="alert"
          className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[var(--lr-flag-fg)]"
        >
          Không tải được audio. Kiểm tra mạng rồi thử lại.
          <button
            type="button"
            className="lr-field cursor-pointer font-semibold"
            onClick={() => {
              setError(false);
              resume.current = { section: section.orderNo, pos };
              audio.current?.load();
            }}
          >
            Thử lại
          </button>
        </div>
      )}
    </section>
  );
}
