import { transcriptionStore } from './transcription-store.js';
import { prisma } from '../../lib/prisma.js';
import { env } from '../../config.js';
import { HttpError } from '../../utils/http.js';
import { downloadObject } from '../../integrations/storage/supabase-storage.js';
import { getTranscriptionProvider } from '../../integrations/ai/transcription.js';

const jobs = transcriptionStore();
export const getTranscriptionJob = jobs.read;

export async function startTranscriptionJob(params: {
  actorId: string;
  skillId: string;
  orderNo: number;
  audioPath: string;
}): Promise<{ jobId: string }> {
  if (!env.GROQ_API_KEY) {
    throw new HttpError(
      503,
      'TRANSCRIBE_UNAVAILABLE',
      'Chưa cấu hình dịch vụ tạo transcript.'
    );
  }

  const skill = await prisma.exam_skills.findUnique({
    where: { id: params.skillId },
    select: {
      id: true,
      skill: true,
      status: true,
    },
  });

  if (!skill) {
    throw new HttpError(404, 'SKILL_NOT_FOUND', 'Không tìm thấy kỹ năng.');
  }

  if (skill.skill !== 'LISTENING') {
    throw new HttpError(
      400,
      'SKILL_NOT_SUPPORTED',
      'Chức năng tạo transcript chỉ hỗ trợ kỹ năng Listening.'
    );
  }

  if (skill.status !== 'DRAFT') {
    throw new HttpError(
      409,
      'SKILL_NOT_DRAFT',
      'Chỉ tạo transcript cho bản đang soạn (DRAFT).'
    );
  }

  // LR-05: Kiểm tra đường dẫn tệp âm thanh thuộc về skill này
  // Bản nháp tạo từ phiên bản đã đăng có thể còn trỏ tới tệp ghi âm của kỹ năng cũ:
  // chấp nhận khi đường dẫn đúng là tệp đã lưu trong chính section này.
  const expectedPrefix = `exam-skills/${params.skillId}/audio/`;
  if (!params.audioPath.startsWith(expectedPrefix)) {
    const saved = await prisma.exam_sections.findFirst({
      where: {
        exam_skill_id: params.skillId,
        order_no: params.orderNo,
        audio_path: params.audioPath,
      },
      select: { id: true },
    });
    if (!saved) {
      throw new HttpError(
        400,
        'INVALID_AUDIO_PATH',
        'Đường dẫn ghi âm không thuộc kỹ năng này.'
      );
    }
  }

  return jobs.start(params, async () => {
    const audio = await downloadObject(params.audioPath);
    const filename = params.audioPath.split('/').pop() || 'audio.mp3';
    const result = await getTranscriptionProvider().transcribe(audio, filename, AbortSignal.timeout(240_000));
    return result.paragraphs;
  });
}
