import { env } from '../../config.js';
import { getTranscriptionProvider, GroqWhisperProvider, type TranscriptionProvider } from '../../integrations/ai/transcription.js';
import { HttpError } from '../../utils/http.js';

const pilotGroq = env.GROQ_API_KEY_PILOT ? new GroqWhisperProvider(env.GROQ_API_KEY_PILOT) : undefined;

export const pilotTranscriber: TranscriptionProvider = {
  async transcribe(...args) {
    if (!env.AI_FEEDBACK_GROQ_FREE_TIER_CONFIRMED) {
      throw new HttpError(503, 'TRANSCRIPT_UNAVAILABLE', 'Chưa xác nhận hạn mức miễn phí Groq.');
    }
    return (pilotGroq ?? getTranscriptionProvider()).transcribe(...args);
  },
};
