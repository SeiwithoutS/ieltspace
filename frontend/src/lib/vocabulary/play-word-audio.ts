import type { Word } from "../../data/vocabulary";

// Phát âm một từ theo giọng US/UK: ưu tiên bản ghi đã chọn, không có thì dùng giọng hệ thống.
// Lỗi (không có giọng, không phát được) báo qua `onError`, dùng chung cho thẻ từ và bảng từ.
export async function playWordAudio(entry: Word, accent: "US" | "UK", player: HTMLAudioElement, onError: (message: string) => void) {
  onError("");
  document.querySelectorAll("audio").forEach((audio) => audio.pause());
  window.speechSynthesis?.cancel();
  const suffix = new RegExp("-" + (accent === "US" ? "us" : "(uk|gb)") + "[.]mp3(?:[?#]|$)", "i");
  const selected = entry.audioCandidates?.find(item => item.url === entry.audio);
  const recording = (accent === "US" ? entry.audioUs : entry.audioUk) || (selected?.accent === accent || suffix.test(entry.audio) ? entry.audio : entry.audioCandidates?.find(item => item.accent === accent)?.url);
  if (recording) {
    player.src = recording;
    try {
      await player.play();
      return;
    } catch {
      // Fall back to the matching system voice when the recording is unavailable.
    }
  }
  const lang = accent === "US" ? "en-US" : "en-GB";
  const synth = window.speechSynthesis;
  const voice = synth?.getVoices().find((item) => item.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
  if (!voice) {
    onError(`Thiết bị chưa có giọng ${accent} để phát từ này.`);
    return;
  }
  const phrase = new SpeechSynthesisUtterance(entry.word);
  phrase.lang = lang;
  phrase.voice = voice;
  phrase.onerror = (event) => {
    if (event.error !== "interrupted" && event.error !== "canceled") onError("Chưa phát được audio.");
  };
  synth.speak(phrase);
}
