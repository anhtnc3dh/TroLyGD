import { useEffect, useRef, useState } from 'react';
import { BookOpenText } from 'lucide-react';
import { DocumentForm } from './components/DocumentForm';
import { ResultPanel } from './components/ResultPanel';
import {
  DOCUMENT_TYPES,
  getDocumentTypeConfig,
  type DocumentTypeId,
} from './types/document';

export default function App() {
  const [docType, setDocType] = useState<DocumentTypeId>('lesson_plan_5512');
  const [subject, setSubject] = useState('Tin học');
  const [grade, setGrade] = useState('10');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('2 tiết');
  const [notes, setNotes] = useState('');
  const [pin, setPin] = useState('');
  const [pinRequired, setPinRequired] = useState(false);

  const [generatedContent, setGeneratedContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((res) => {
        const type = res.headers.get('content-type') ?? '';
        return res.ok && type.includes('application/json') ? res.json() : null;
      })
      .then((data) => {
        if (active && data && typeof data.pinRequired === 'boolean') {
          setPinRequired(data.pinRequired);
        }
      })
      .catch(() => {
        // Bỏ qua khi chạy trên môi trường tĩnh (không có backend API)
      });

    return () => {
      active = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleDocTypeChange = (nextType: DocumentTypeId) => {
    setDocType(nextType);
    const nextConfig = getDocumentTypeConfig(nextType);
    if (nextType === 'exam' && duration === '2 tiết') {
      setDuration('45 phút');
    } else if (nextType === 'teaching_plan' && (duration === '2 tiết' || duration === '45 phút')) {
      setDuration('18 tuần (36 tiết)');
    } else if (nextType === 'lesson_plan_5512' && (duration === '45 phút' || duration === '18 tuần (36 tiết)')) {
      setDuration('2 tiết');
    } else if (!nextConfig.showDuration) {
      setDuration('');
    }
  };

  const handleFillSample = () => {
    const config = getDocumentTypeConfig(docType);
    setSubject(config.sample.subject);
    setGrade(config.sample.grade);
    setTitle(config.sample.title);
    setDuration(config.sample.duration);
    setNotes(config.sample.notes);
    setError(null);
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsGenerating(false);
  };

  const handleClear = () => {
    if (isGenerating) {
      handleCancel();
    }
    setGeneratedContent('');
    setError(null);
  };

  const handleNewDocument = () => {
    handleClear();
    setTitle('');
    setNotes('');
    window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 50);
  };

  const handleGenerate = async () => {
    const trimmedSubject = subject.trim();
    const trimmedGrade = grade.trim();
    const trimmedTitle = title.trim();

    if (!trimmedSubject || !trimmedGrade || !trimmedTitle) {
      setError('Vui lòng nhập đầy đủ Môn học, Khối lớp và Tên bài học / Tên đề tài.');
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setError(null);
    setGeneratedContent('');

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docType,
          subject: trimmedSubject,
          grade: trimmedGrade,
          title: trimmedTitle,
          duration: getDocumentTypeConfig(docType).showDuration
            ? duration.trim()
            : '',
          notes: notes.trim(),
          pin: pin.trim(),
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';

      if (!response.ok) {
        let serverMessage = '';
        if (contentType.includes('application/json')) {
          const data = (await response.json().catch(() => null)) as
            | { error?: string; message?: string }
            | null;
          serverMessage = data?.error || data?.message || '';
        } else {
          const rawText = (await response.text().catch(() => '')).trim();
          if (rawText && !rawText.startsWith('<!doctype') && !rawText.startsWith('<html')) {
            serverMessage = rawText.slice(0, 300);
          }
        }
        throw new Error(
          serverMessage ||
            `Yêu cầu tới /api/generate thất bại (HTTP ${response.status}${
              response.statusText ? ` ${response.statusText}` : ''
            }).`
        );
      }

      if (contentType.includes('application/json')) {
        const data = (await response.json().catch(() => null)) as
          | { text?: string; content?: string; error?: string }
          | null;
        if (data?.error) {
          throw new Error(data.error);
        }
        const text = (data?.text ?? data?.content ?? '').trim();
        if (!text) {
          throw new Error(
            'Máy chủ trả về phản hồi rỗng. Vui lòng thử lại với mô tả chi tiết hơn.'
          );
        }
        setGeneratedContent(text);
        return;
      }

      if (!response.body || !contentType.includes('text/event-stream')) {
        throw new Error(
          `Phản hồi từ /api/generate không đúng định dạng (HTTP ${response.status}, content-type: ${
            contentType || 'không xác định'
          }). Vui lòng kiểm tra cấu hình route /api/generate trên máy chủ.`
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const line = rawEvent
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          let payload: { type?: string; text?: string; message?: string } | null = null;
          try {
            payload = JSON.parse(line.slice(6)) as {
              type?: string;
              text?: string;
              message?: string;
            };
          } catch {
            continue;
          }

          if (payload?.type === 'delta' && payload.text) {
            setGeneratedContent((prev) => prev + payload.text);
          } else if (payload?.type === 'error') {
            throw new Error(
              payload.message || 'Đã xảy ra lỗi trong quá trình soạn thảo.'
            );
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể tạo tài liệu lúc này. Vui lòng thử lại.';
      setError(message);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsGenerating(false);
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-slate-900">
      {/* Thanh tiêu đề 3 vùng tối giản */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-bold tracking-tight text-slate-900 sm:text-lg"
          >
            <BookOpenText className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <span>Trợ Lý Giáo Dục AI</span>
          </a>

          <nav
            aria-label="Chọn nhanh loại tài liệu"
            className="hidden items-center gap-6 md:flex"
          >
            {DOCUMENT_TYPES.map((item) => {
              const active = docType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleDocTypeChange(item.id)}
                  className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
                    active
                      ? 'text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.shortLabel}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-[20px] left-0 h-0.5 bg-blue-700"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleNewDocument}
            className="shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:text-sm"
          >
            Tài liệu mới
          </button>
        </div>
      </header>

      {/* Bố cục chính 2 cột (Responsive) */}
      <main
        id="top"
        className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start lg:px-8"
      >
        <div className="w-full shrink-0 lg:sticky lg:top-[88px] lg:w-[400px] xl:w-[430px]">
          <DocumentForm
            docType={docType}
            subject={subject}
            grade={grade}
            title={title}
            duration={duration}
            notes={notes}
            pin={pin}
            pinRequired={pinRequired}
            isGenerating={isGenerating}
            titleInputRef={titleInputRef}
            onDocTypeChange={handleDocTypeChange}
            onSubjectChange={setSubject}
            onGradeChange={setGrade}
            onTitleChange={setTitle}
            onDurationChange={setDuration}
            onNotesChange={setNotes}
            onPinChange={setPin}
            onFillSample={handleFillSample}
            onSubmit={handleGenerate}
            onCancel={handleCancel}
          />
        </div>

        <div className="min-w-0 flex-1">
          <ResultPanel
            docType={docType}
            subject={subject}
            grade={grade}
            title={title}
            content={generatedContent}
            isGenerating={isGenerating}
            error={error}
            onClear={handleClear}
          />
        </div>
      </main>

      {/* Chân trang */}
      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center sm:px-6">
        <p className="text-xs text-slate-500">
          Nội dung do AI hỗ trợ tạo — giáo viên cần rà soát chuyên môn trước khi sử dụng.
        </p>
      </footer>
    </div>
  );
}
