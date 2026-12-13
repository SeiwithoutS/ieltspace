import { createHash } from 'node:crypto';
import { detectAudioExtension, detectImageExtension, uploadSkillAudio, uploadSkillImage } from '../../integrations/storage/supabase-storage.js';
import { HttpError } from '../../utils/http.js';
import type { ExamImportInput } from './exam-import.schema.js';
import type { saveSkillContentInTx } from './exam-editor.service.js';

type SaveInput = Parameters<typeof saveSkillContentInTx>[2];

export async function readImportForm(body: Buffer, contentType: string) {
  try {
    const form = await new Response(new Uint8Array(body), { headers: { 'Content-Type': contentType } }).formData();
    const payload = form.get('payload');
    if (typeof payload !== 'string' || form.getAll('payload').length !== 1 || payload.length > 2_000_000) throw new Error();
    form.delete('payload');
    return { payload: JSON.parse(payload) as unknown, form };
  } catch {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Tệp đính kèm hoặc nội dung nhập đề không hợp lệ.');
  }
}

export async function prepareImportAssets(input: ExamImportInput, form?: FormData) {
  const allowed = input.skill === 'LISTENING' ? /^section_([1-4])_audio$/
    : input.skill === 'READING' ? /^passage_([1-3])_image$/
    : input.skill === 'WRITING' && input.form === 'ACADEMIC' ? /^task_(1)_image$/ : null;
  const files = [];
  let total = 0;
  const seen = new Set<string>();
  for (const [key, file] of form ?? []) {
    const [field, row] = key.split(':');
    const match = allowed?.exec(field);
    const validKey = /^\w{1,64}:[1-9]\d{0,2}$/.test(key);
    const location = validKey ? 'Huong_dan · B' + row + ' · ' + field : 'Huong_dan';
    if (!match || !validKey || seen.has(field) || typeof file === 'string'
      || !file.name || file.name.length > 255 || /[\\/\x00-\x1f]/.test(file.name)) {
      throw new HttpError(400, 'EXAM_IMPORT_ASSET_INVALID', location + ' · Trường tệp không hợp lệ hoặc bị lặp.');
    }
    seen.add(field);
    const audio = input.skill === 'LISTENING';
    total += file.size;
    if (total > 50 * 1024 ** 2 || !file.size || file.size > (audio ? 50 : 5) * 1024 ** 2) {
      throw new HttpError(400, 'EXAM_IMPORT_ASSET_INVALID', location + ' · Dung lượng tệp không hợp lệ.');
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const ext = file.name.split('.').pop()?.toLowerCase();
    let mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/' + ext;
    try {
      if (audio) {
        const format = detectAudioExtension(bytes, 'audio/' + ext);
        if (format !== ext) throw new Error();
        mime = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4' }[format];
      } else {
        detectImageExtension(bytes, mime);
      }
    } catch {
      throw new HttpError(400, 'EXAM_IMPORT_ASSET_INVALID', location + ' · Nội dung tệp không đúng định dạng.');
    }
    files.push({ field, orderNo: Number(match[1]), name: file.name, bytes, mime, hash: createHash('sha256').update(bytes).digest('hex') });
  }
  return files.sort((a, b) => a.field.localeCompare(b.field));
}

export type ImportAssets = Awaited<ReturnType<typeof prepareImportAssets>>;

export async function attachImportAssets(skillId: string, content: SaveInput, files: ImportAssets, uploaded: string[]) {
  for (const file of files) {
    const upload = file.mime.startsWith('audio/') ? uploadSkillAudio : uploadSkillImage;
    const { path } = await upload(skillId, file.bytes, file.mime);
    uploaded.push(path);
    const { name, orderNo } = file;
    if (content.writing) {
      content.writing.tasks[0].imagePath = path;
    } else if (content.listening) {
      const section = content.listening.sections!.find(item => item.orderNo === orderNo)!;
      section.audio = { path, name, sizeBytes: file.bytes.length, durationSec: 0 };
    } else if (content.reading) {
      const section = content.reading.sections!.find(item => item.orderNo === orderNo)!;
      section.images = [{ path, name, caption: '' }];
    }
  }
}
