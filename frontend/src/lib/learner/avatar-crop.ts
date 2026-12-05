import type { CropGeometry } from './profile-metrics';

export { cropGeometry } from './profile-metrics';

const OUTPUT_SIZE = 512;
const LIMIT_ERROR = 'Ảnh sau khi cắt vượt giới hạn dung lượng.';

type Drawable = CanvasImageSource & { width: number; height: number };

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

// Vẽ vùng cắt lên canvas 512x512 và xuất File; JPEG giảm chất lượng dần nếu vượt maxBytes.
export async function cropToFile(
  img: Drawable,
  geometry: CropGeometry,
  opts: { type: 'image/jpeg' | 'image/png'; maxBytes: number; name: string },
): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ cắt ảnh.');
  if (opts.type === 'image/jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  }
  ctx.drawImage(img, geometry.sx, geometry.sy, geometry.sSize, geometry.sSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  const qualities = opts.type === 'image/jpeg' ? [0.92, 0.82, 0.72, 0.62, 0.52, 0.5] : [undefined];
  for (const q of qualities) {
    const blob = await toBlob(canvas, opts.type, q);
    if (!blob) throw new Error('Không thể xuất ảnh sau khi cắt.');
    if (blob.size <= opts.maxBytes) return new File([blob], opts.name, { type: opts.type });
  }
  throw new Error(LIMIT_ERROR);
}
