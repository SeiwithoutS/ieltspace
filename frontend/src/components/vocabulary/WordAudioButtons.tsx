import { useState } from "react";
import type { Word } from "../../data/vocabulary";
import { playWordAudio } from "../../lib/vocabulary/play-word-audio";
import { Button, Icon } from "../shared/ui";

// Nút nghe thử US/UK ngay trong danh sách từ (chế độ chỉ xem); chỉ hiện khi từ đã có audio.
export function WordAudioButtons({ entry }: { entry: Word }) {
  const [error, setError] = useState("");
  if (!entry.audio) return null;
  return (
    <span className="vocab-audio-buttons">
      {(["US", "UK"] as const).map(accent => (
        <Button key={accent} size="xs" className="press" title={`Nghe giọng ${accent}`}
          aria-label={`Nghe phát âm ${accent} của ${entry.word || "từ mới"}`}
          onClick={event => {
            const player = event.currentTarget.parentElement?.querySelector("audio");
            if (player) void playWordAudio(entry, accent, player, setError);
          }}>
          <Icon name="play" size={12} />
          {accent}
        </Button>
      ))}
      <audio preload="none" />
      {error && <small role="status" className="vocab-word-sub">{error}</small>}
    </span>
  );
}
