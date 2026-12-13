import RecordingList, { type DoneRecording, type LoadAudio } from "../attempts/RecordingList";
import { recordingLabel } from "../../lib/attempts/recording-files";
import { sectionLabel } from "../../lib/grading/review";
import type { TranscriptSource } from "../../lib/grading/ai-feedback-api";
import { resultMuted } from "./result-ui";
import ResultPane from "./ResultPane";

type WritingText = { sectionId: string; number: number; text: string; wordCount: number };

/**
 * Khung "bài đã làm". Writing hiện bài viết từng Task; Speaking hiện từng câu với bản ghi nghe lại và
 * bản chép lời (nếu đã có). Hết hạn lưu thì chỉ báo nội dung đã bị xóa.
 */
export default function SubmissionPanel({ skill, available, texts, recordings, transcripts, loadAudio }: {
  skill: "WRITING" | "SPEAKING";
  available: boolean;
  texts: WritingText[];
  recordings: DoneRecording[];
  transcripts: TranscriptSource[];
  loadAudio: LoadAudio;
}) {
  const writing = skill === "WRITING";
  return (
    <ResultPane title={writing ? "Bài viết đã làm" : "Bài nói đã làm"}>
      <div className="[padding:0_24px_22px] [font-size:15px]">
        {!available ? (
          <p className={"m-0 " + resultMuted}>Nội dung gốc đã hết hạn lưu.</p>
        ) : writing ? (
          texts.map((item) => (
            <div key={item.sectionId} className="[margin-top:12px]">
              {texts.length > 1 && (
                <div className="flex items-baseline justify-between gap-3 font-semibold">
                  <span>{sectionLabel("WRITING", item.number)}</span>
                  <span className={"[font-size:13px] font-normal " + resultMuted}>{item.wordCount} từ</span>
                </div>
              )}
              <div className="[line-height:1.85] whitespace-pre-wrap break-words">{item.text}</div>
            </div>
          ))
        ) : (
          recordings.map((item) => {
            const row = transcripts.find((entry) => entry.questionId === item.id);
            return (
              <div key={item.id}>
                <RecordingList items={[item]} loadAudio={loadAudio} />
                <p lang="en" className={"m-0 [padding:0_0_10px] [font-size:14px] [line-height:1.7] whitespace-pre-wrap break-words " + (row?.text ? "" : resultMuted)}>
                  {row?.text ?? (row?.status === "UNAVAILABLE" ? `Chưa phiên âm được ${recordingLabel(item.id).toLowerCase()}.` : "Chưa có bản chép lời. Bản chép lời xuất hiện sau khi chấm bằng AI.")}
                </p>
              </div>
            );
          })
        )}
      </div>
    </ResultPane>
  );
}
