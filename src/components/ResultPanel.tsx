import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileDown,
  FileText,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  getDocumentTypeConfig,
  type DocumentTypeId,
} from '../types/document';
import { exportMarkdownToDocx } from '../utils/exportDocx';
import { MarkdownViewer } from './MarkdownViewer';

interface ResultPanelProps {
  docType: DocumentTypeId;
  subject: string;
  grade: string;
  title: string;
  content: string;
  isGenerating: boolean;
  error: string | null;
  onClear: () => void;
}

export function ResultPanel({
  docType,
  subject,
  grade,
  title,
  content,
  isGenerating,
  error,
  onClear,
}: ResultPanelProps) {
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const config = getDocumentTypeConfig(docType);
  const hasContent = content.trim().length > 0;

  const handleCopy = async () => {
    if (!hasContent) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary textarea
      const textarea = document.createElement('textarea');
      textarea.value = content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleExportDocx = async () => {
    if (!hasContent || isExporting) return;
    setIsExporting(true);
    setExportError(null);
    try {
      const fileTitle = title.trim() || `${config.shortLabel}_${subject}_${grade}`;
      await exportMarkdownToDocx(content, fileTitle);
    } catch (err) {
      console.error('Export DOCX error:', err);
      setExportError(
        'Không thể tạo file Word (.docx). Vui lòng thử sao chép văn bản hoặc thử lại.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section
      aria-label="Kết quả tài liệu"
      className="flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:min-h-[calc(100vh-148px)]"
    >
      {/* Thanh công cụ phía trên */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="truncate font-semibold text-slate-900">
              {config.shortLabel}
            </span>
            {subject.trim() && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="truncate">{subject.trim()}</span>
              </>
            )}
            {grade.trim() && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="shrink-0 tabular-nums">Lớp {grade.trim()}</span>
              </>
            )}
          </div>
          {isGenerating && (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-blue-700">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Đang sinh nội dung trực tiếp...</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!hasContent}
            className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-45 ${
              copied
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Sao chép văn bản</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportDocx}
            disabled={!hasContent || isGenerating || isExporting}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-700 bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-500"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Đang xuất...</span>
              </>
            ) : (
              <>
                <FileDown className="h-3.5 w-3.5" />
                <span>Tải file Word (.docx)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={!hasContent && !error && !isGenerating}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Xóa / Làm mới</span>
          </button>
        </div>
      </div>

      {/* Thông báo lỗi xuất Word nếu có */}
      {exportError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{exportError}</span>
        </div>
      )}

      {/* Khung hiển thị nội dung */}
      <div className="doc-scroll flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold">Không thể hoàn tất yêu cầu</p>
              <p className="mt-1 leading-relaxed text-red-800">{error}</p>
            </div>
          </div>
        )}

        {hasContent ? (
          <MarkdownViewer content={content} />
        ) : isGenerating ? (
          <div className="max-w-[68ch] space-y-5" aria-busy="true" aria-label="Đang tạo tài liệu">
            <div className="space-y-2.5">
              <div className="h-7 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="space-y-2 pt-3">
              <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="space-y-2 pt-2">
              <div className="h-5 w-2/5 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-10/12 animate-pulse rounded bg-slate-100" />
              <div className="h-24 w-full animate-pulse rounded-lg bg-slate-100" />
            </div>
            <p className="pt-2 text-xs text-slate-500">
              Hệ thống đang lập dàn ý chuẩn sư phạm và soạn thảo nội dung...
            </p>
          </div>
        ) : (
          <div className="mx-auto flex h-full max-w-[62ch] flex-col justify-center py-6">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-700">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold tracking-tight text-slate-900">
              Khung xem trước tài liệu
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Điền thông tin ở cột bên trái và nhấn{' '}
              <strong className="font-semibold text-slate-800">
                Tạo tài liệu bằng AI
              </strong>
              . Với loại tài liệu{' '}
              <strong className="font-semibold text-slate-800">
                {config.label}
              </strong>
              , bản thảo sẽ tuân theo cấu trúc chuẩn sau:
            </p>

            <ol className="mt-6 divide-y divide-slate-200 border-t border-b border-slate-200">
              {config.outline.map((item, idx) => (
                <li key={item.heading} className="flex items-start gap-3.5 py-3.5">
                  <span className="mt-0.5 font-mono text-xs font-medium text-slate-400 tabular-nums">
                    0{idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.heading}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <p className="mt-5 text-xs leading-relaxed text-slate-500">
              Hỗ trợ hiển thị bảng biểu, danh sách, mã nguồn Python/C++ có tô màu cú
              pháp và tải trực tiếp về máy dưới dạng file Word (.docx) dùng phông
              Times New Roman chuẩn tiếng Việt.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
