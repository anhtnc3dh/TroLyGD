import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  buildUserPrompt,
  getSystemInstruction,
  type ServerDocumentType,
} from './server/prompts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const ALLOWED_DOC_TYPES = new Set<ServerDocumentType>([
  'lesson_plan_5512',
  'skkn',
  'teaching_plan',
  'exam',
]);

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
        'Khóa API Gemini chưa hợp lệ hoặc chưa có quyền truy cập. Vui lòng kiểm tra biến môi trường GEMINI_API_KEY trong mục Settings > Secrets.',
    };
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || statusMatch === 429) {
    return {
      status: 429,
      message:
        'Đã vượt giới hạn lượt gọi Gemini API hiện tại. Vui lòng thử lại sau ít phút hoặc kiểm tra hạn mức API key trong Settings > Secrets.',
    };
  }

  if (statusMatch === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message:
        'Không tìm thấy mô hình AI được cấu hình. Vui lòng kiểm tra lại cấu hình hệ thống.',
    };
  }

  return {
    status: 500,
    message:
      'Không thể tạo tài liệu lúc này do lỗi kết nối tới dịch vụ AI. Vui lòng thử lại sau giây lát.',
  };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/config', (_req, res) => {
    res.json({
      pinRequired: getConfiguredPin().length > 0,
    });
  });

  app.post('/api/generate', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawDocType = sanitizeText(body.docType, 40) as ServerDocumentType;
    const subject = sanitizeText(body.subject, 120);
    const grade = sanitizeText(body.grade, 60);
    const title = sanitizeText(body.title, 300);
    const duration = sanitizeText(body.duration, 120);
    const notes = sanitizeText(body.notes, 4000);
    const pin = sanitizeText(body.pin, 128);

    if (!ALLOWED_DOC_TYPES.has(rawDocType)) {
      res.status(400).json({ error: 'Loại tài liệu không hợp lệ.' });
      return;
    }

    if (!subject || !grade || !title) {
      res.status(400).json({
        error: 'Vui lòng nhập đầy đủ Môn học, Khối lớp và Tên bài học / Tên đề tài.',
      });
      return;
    }

    const configuredPin = getConfiguredPin();
    if (configuredPin.length > 0) {
      if (!pin || !verifyPin(pin, configuredPin)) {
        res.status(401).json({
          error: 'Mã PIN truy cập không chính xác. Vui lòng kiểm tra lại.',
        });
        return;
      }
    }

    const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'Chưa cấu hình biến môi trường GEMINI_API_KEY trên máy chủ. Vui lòng thêm GEMINI_API_KEY trong Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const systemInstruction = getSystemInstruction(rawDocType);
    const userPrompt = buildUserPrompt({
      docType: rawDocType,
      subject,
      grade,
      title,
      duration,
      notes,
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (clientClosed || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const stream = await ai.interactions.create({
        model: MODEL_NAME,
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'medium',
        },
        stream: true,
        store: false,
      });

      let hasOutput = false;
      for await (const event of stream) {
        if (clientClosed) {
          break;
        }
        if (
          event.event_type === 'step.delta' &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          hasOutput = true;
          sendEvent({ type: 'delta', text: event.delta.text });
        }
      }

      if (!clientClosed) {
        if (!hasOutput) {
          sendEvent({
            type: 'error',
            message: 'Mô hình không trả về nội dung. Vui lòng thử lại với mô tả chi tiết hơn.',
          });
        } else {
          sendEvent({ type: 'done' });
        }
      }
    } catch (error) {
      console.error('Gemini generation error:', error);
      if (!clientClosed) {
        const formatted = formatGeminiError(error);
        sendEvent({ type: 'error', message: formatted.message });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Trợ Lý Giáo Dục AI server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
