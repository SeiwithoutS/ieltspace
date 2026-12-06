import { env } from '../../config.js';
import { detectImageExtension, getStorageClient } from '../../integrations/storage/supabase-storage.js';
import { HttpError } from '../../utils/http.js';
import type { WritingTextRecord } from '../attempts/attempts.repository.js';
import { WRITING_TASK_KEYS } from '../attempts/attempts.schemas.js';
import { countWords } from '../attempts/attempts.service.js';
import { sectionsToWriting, type RawSection } from '../exams/exam-content.mapper.js';

const maxImageBytes = 5 * 1024 * 1024;
type ImageMime = 'image/jpeg' | 'image/png' | 'image/webp';
const imageTypes = new Map<string, ImageMime>([['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'], ['png', 'image/png'], ['webp', 'image/webp']]);
type Issue = 'MISSING_RESPONSE' | 'MISSING_PROMPT' | 'MISSING_TASK_IMAGE';
export type DownloadWritingImage = (objectPath: string, signal?: AbortSignal) => Promise<Buffer | null>;
export type WritingExamSection = RawSection & { form: 'ACADEMIC' | 'GENERAL'; versionNumber: number };

function imageObjectPath(reference: string) {
  try {
    if (reference.includes('://')) {
      const url = new URL(reference);
      const folder = `/storage/v1/object/public/${env.STORAGE_BUCKET_EXAM_ASSETS}/`;
      if (url.origin !== new URL(env.SUPABASE_URL).origin || !url.pathname.startsWith(folder) || url.username || url.password) return null;
      reference = decodeURIComponent(url.pathname.slice(folder.length));
    }
    return reference.split('/').every(part => /^[a-z0-9_.-]+$/i.test(part) && part !== '.' && part !== '..') ? reference : null;
  } catch {
    return null;
  }
}

const downloadExamImage: DownloadWritingImage = async (path, signal) => {
  const timeout = AbortSignal.timeout(10_000);
  const { data, error } = await getStorageClient().storage.from(env.STORAGE_BUCKET_EXAM_ASSETS)
    .download(path, {}, { cache: 'no-store', signal: signal ? AbortSignal.any([signal, timeout]) : timeout }).asStream();
  signal?.throwIfAborted();
  if (error || !data) {
    const failure = error as { status?: number; statusCode?: string | number; code?: string; message?: string } | null;
    if (Number(failure?.statusCode ?? failure?.status) === 404 || failure?.code === 'NoSuchKey' || failure?.message === 'Object not found') return null;
    throw new HttpError(503, 'STORAGE_UNAVAILABLE', 'Chưa đọc được ảnh đề Writing từ kho lưu trữ.');
  }
  const reader = data.getReader();
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, size);
      size += value.byteLength;
      if (size > maxImageBytes) return null;
      chunks.push(value);
    }
  } catch {
    signal?.throwIfAborted();
    throw new HttpError(503, 'STORAGE_UNAVAILABLE', 'Chưa đọc đủ ảnh đề Writing từ kho lưu trữ.');
  } finally { void reader.cancel().catch(() => undefined); }
};

async function readTaskImage(reference: string | null, download: DownloadWritingImage, signal?: AbortSignal) {
  const path = reference ? imageObjectPath(reference) : null;
  if (!path) return null;
  const extension = path.split('.').at(-1)?.toLowerCase();
  const mimeType = imageTypes.get(extension ?? '');
  if (!mimeType) return null;
  signal?.throwIfAborted();
  const bytes = await download(path, signal);
  if (!bytes?.length || bytes.length > maxImageBytes) return null;
  try { detectImageExtension(bytes, mimeType, 'WRITING_IMAGE_TYPE'); }
  catch { return null; }
  return { mimeType, bytes };
}

export async function assembleWritingTasks({ exam, sections, texts, download = downloadExamImage, signal }: {
  exam: WritingExamSection[]; sections: number[]; texts: WritingTextRecord[]; download?: DownloadWritingImage; signal?: AbortSignal;
}) {
  const form = exam[0].form;
  const mapped = sectionsToWriting(exam);
  const tasks = [];
  for (const number of sections) {
    const taskKey = WRITING_TASK_KEYS[number - 1];
    const { prompt, imagePath, essayType, topic } = mapped.tasks[number - 1];
    const text = texts.find(row => row.taskKey === taskKey)?.text ?? '';
    const wordCount = countWords(text);
    const needsImage = form === 'ACADEMIC' && number === 1;
    const image = needsImage ? await readTaskImage(imagePath, download, signal) : null;
    const issues: Issue[] = [];
    if (!wordCount) issues.push('MISSING_RESPONSE');
    if (!prompt.trim()) issues.push('MISSING_PROMPT');
    if (needsImage && !image) issues.push('MISSING_TASK_IMAGE');
    tasks.push({ number, taskKey, prompt, essayType: essayType ?? null, topic: topic ?? null, text, wordCount, image, issues });
  }
  return tasks;
}
