import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';
import {
  buildUserPrompt,
  getSystemInstruction,
  type ServerDocumentType,
} from '../server/prompts.ts';

type VercelRequest = IncomingMessage & {
  method?: string;
  body?: unknown;
};

type VercelResponse = ServerResponse & {
  status?: (code: number) => VercelResponse;
  json?: (body: unknown) => VercelResponse;
};

const MODEL_NAME = 'gemini-helium';
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB

const ALLOWED_DOC_TYPES = new Set<ServerDocumentType>([
  'lesson_plan_5512',
  'skkn',
  'teaching_plan',
  'exam',
]);

function sendJson(res: VercelResponse, statusCode: number, payload: unknown): void {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const target = res.status(statusCode);
    if (typeof target.json === 'function') {
      target.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function getConfiguredPin(): string {
  return (process.env.APP_ACCESS_PIN ?? '').trim();
}

function verifyPin(provided: string, expected: string): boolean {
  const hashA = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  if (Buffer.isBuffer(req.body)) {
    return JSON.parse(req.body.toString('utf8')) as Record<string, unknown>;
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>);
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', reject);
  });
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const statusMatch =
    (typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status?: unknown }).status)
      : NaN) || NaN;

  if (
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('PERMISSION_DENIED') ||
    statusMatch === 403 ||
    (statusMatch === 400 && rawMessage.toLowerCase().includes('api key'))
  ) {
    return {
      status: 401,
      message:
        'Khóa API Gemini chưa hợp lệ hoặc chưa có quyền truy cập. Vui lòng kiểm tra biến môi trường GEMINI_API_KEY trong phần cấu hình Vercel (Settings > Environment Variables).',
    };
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || statusMatch === 429) {
    return {
      status: 429,
      message:
        'Đã vượt giới hạn lượt gọi Gemini API hiện tại. Vui lòng thử lại sau ít phút hoặc kiểm tra hạn mức API key.',
    };
  }

  if (statusMatch === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message:
        'Không tìm thấy mô hình AI được cấu hình. Vui lòng kiểm tra lại tên mô hình trên máy chủ.',
    };
  }

  return {
    status: 500,
    message:
      'Không thể tạo tài liệu lúc này do lỗi kết nối tới dịch vụ AI. Vui lòng thử lại sau giây lát.',
  };
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Phương thức không được hỗ trợ. Vui lòng dùng POST.' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Dữ liệu gửi lên quá lớn.' });
      return;
    }
    sendJson(res, 400, { error: 'Dữ liệu JSON gửi lên không hợp lệ.' });
    return;
  }

  const rawDocType = sanitizeText(body.docType, 40) as ServerDocumentType;
  const subject = sanitizeText(body.subject, 120);
  const grade = sanitizeText(body.grade, 60);
  const title = sanitizeText(body.title, 300);
  const duration = sanitizeText(body.duration, 120);
  const notes = sanitizeText(body.notes, 4000);
  const pin = sanitizeText(body.pin, 128);

  if (!ALLOWED_DOC_TYPES.has(rawDocType)) {
    sendJson(res, 400, { error: 'Loại tài liệu không hợp lệ.' });
    return;
  }

  if (!subject || !grade || !title) {
    sendJson(res, 400, {
      error: 'Vui lòng nhập đầy đủ Môn học, Khối lớp và Tên bài học / Tên đề tài.',
    });
    return;
  }

  const configuredPin = getConfiguredPin();
  if (configuredPin.length > 0 && (!pin || !verifyPin(pin, configuredPin))) {
    sendJson(res, 401, {
      error: 'Mã PIN truy cập không chính xác. Vui lòng kiểm tra lại.',
    });
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey) {
    sendJson(res, 503, {
      error:
        'Chưa cấu hình biến môi trường GEMINI_API_KEY trên máy chủ. Vui lòng thêm GEMINI_API_KEY trong Settings > Environment Variables rồi redeploy.',
    });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: buildUserPrompt({
        docType: rawDocType,
        subject,
        grade,
        title,
        duration,
        notes,
      }),
      system_instruction: getSystemInstruction(rawDocType),
      generation_config: {
        thinking_level: 'medium',
      },
      store: false,
    });

    const outputText = (interaction.output_text ?? '').trim();
    if (!outputText) {
      sendJson(res, 502, {
        error: 'Mô hình AI không trả về nội dung. Vui lòng thử lại với mô tả chi tiết hơn.',
      });
      return;
    }

    sendJson(res, 200, { text: outputText });
  } catch (error) {
    console.error('Vercel Gemini generation error:', error);
    const formatted = formatGeminiError(error);
    sendJson(res, formatted.status, { error: formatted.message });
  }
}
