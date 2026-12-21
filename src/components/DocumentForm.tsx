import { useState, type FormEvent, type RefObject } from 'react';
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  DOCUMENT_TYPES,
  GRADE_QUICK_OPTIONS,
  SUBJECT_SUGGESTIONS,
  getDocumentTypeConfig,
  type DocumentTypeId,
} from '../types/document';

interface DocumentFormProps {
  docType: DocumentTypeId;
  subject: string;
  grade: string;
  title: string;
  duration: string;
  notes: string;
  pin: string;
  pinRequired: boolean;
  isGenerating: boolean;
  titleInputRef?: RefObject<HTMLInputElement | null>;
  onDocTypeChange: (nextType: DocumentTypeId) => void;
  onSubjectChange: (value: string) => void;
  onGradeChange: (value: string) => void;
  onTitleChange: (value: string) => void;
  onDurationChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onPinChange: (value: string) => void;
  onFillSample: () => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function DocumentForm({
  docType,
  subject,
  grade,
  title,
  duration,
  notes,
  pin,
  pinRequired,
  isGenerating,
  titleInputRef,
  onDocTypeChange,
  onSubjectChange,
  onGradeChange,
  onTitleChange,
  onDurationChange,
  onNotesChange,
  onPinChange,
  onFillSample,
  onSubmit,
  onCancel,
}: DocumentFormProps) {
  const [showPin, setShowPin] = useState(false);
  const config = getDocumentTypeConfig(docType);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isGenerating) return;
    onSubmit();
  };

  return (
    <section
      aria-label="Thông tin soạn thảo tài liệu"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="mb-5 flex items-baseline justify-between gap-3 border-b border-slate-100 pb-4">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">
          Thông tin tài liệu
        </h2>
        <button
          type="button"
          onClick={onFillSample}
          disabled={isGenerating}
          className="shrink-0 whitespace-nowrap text-xs font-medium text-blue-700 underline-offset-4 transition-colors hover:text-blue-800 hover:underline disabled:opacity-50"
        >
          Điền ví dụ mẫu
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Loại tài liệu */}
        <div>
          <label
            htmlFor="doc-type"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Loại tài liệu
          </label>
          <select
            id="doc-type"
            value={docType}
            onChange={(e) => onDocTypeChange(e.target.value as DocumentTypeId)}
            disabled={isGenerating}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
          >
            {DOCUMENT_TYPES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            {config.subtitle}
          </p>
        </div>

        {/* Môn học & Khối lớp */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <div>
            <label
              htmlFor="subject"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Môn học <span className="text-red-600">*</span>
            </label>
            <input
              id="subject"
              type="text"
              list="subject-suggestions"
              value={subject}
              onChange={(e) => onSubjectChange(e.target.value)}
              disabled={isGenerating}
              placeholder="Ví dụ: Tin học"
              required
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none disabled:bg-slate-50"
            />
            <datalist id="subject-suggestions">
              {SUBJECT_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="grade"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Khối lớp <span className="text-red-600">*</span>
            </label>
            <input
              id="grade"
              type="text"
              value={grade}
              onChange={(e) => onGradeChange(e.target.value)}
              disabled={isGenerating}
              placeholder="10, 11, 12 hoặc tùy chỉnh"
              required
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none disabled:bg-slate-50"
            />
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500">Chọn nhanh:</span>
              {GRADE_QUICK_OPTIONS.map((opt) => {
                const active = grade.trim() === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGradeChange(opt)}
                    className={`rounded px-2 py-0.5 text-xs font-medium transition-colors tabular-nums ${
                      active
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tên bài học / Tên đề tài */}
        <div>
          <label
            htmlFor="title"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            {config.titleLabel} <span className="text-red-600">*</span>
          </label>
          <input
            ref={titleInputRef}
            id="title"
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            disabled={isGenerating}
            placeholder={config.titlePlaceholder}
            required
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none disabled:bg-slate-50"
          />
        </div>

        {/* Số tiết / Thời lượng (ẩn khi chọn SKKN) */}
        {config.showDuration && (
          <div>
            <label
              htmlFor="duration"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              {config.durationLabel}
            </label>
            <input
              id="duration"
              type="text"
              value={duration}
              onChange={(e) => onDurationChange(e.target.value)}
              disabled={isGenerating}
              placeholder={config.durationPlaceholder}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none disabled:bg-slate-50"
            />
          </div>
        )}

        {/* Yêu cầu bổ sung */}
        <div>
          <label
            htmlFor="notes"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            {config.notesLabel}
          </label>
          <textarea
            id="notes"
            rows={4}
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            disabled={isGenerating}
            placeholder={config.notesPlaceholder}
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none disabled:bg-slate-50"
          />
          {config.notesHint && (
            <p className="mt-1.5 text-xs text-slate-500">{config.notesHint}</p>
          )}
        </div>

        {/* Mã PIN truy cập */}
        <div className="border-t border-slate-100 pt-4">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="access-pin"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-800"
            >
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              <span>Mã PIN truy cập</span>
            </label>
            <span className="text-xs text-slate-500">
              {pinRequired ? 'Bắt buộc' : 'Tùy chọn'}
            </span>
          </div>
          <div className="relative">
            <input
              id="access-pin"
              type={showPin ? 'text' : 'password'}
              value={pin}
              onChange={(e) => onPinChange(e.target.value)}
              disabled={isGenerating}
              required={pinRequired}
              autoComplete="off"
              placeholder={
                pinRequired
                  ? 'Nhập mã PIN do quản trị viên cấp'
                  : 'Không bắt buộc nếu chưa bật khóa PIN'
              }
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-11 pl-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none disabled:bg-slate-50"
            />
            <button
              type="button"
              onClick={() => setShowPin((prev) => !prev)}
              aria-label={showPin ? 'Ẩn mã PIN' : 'Hiện mã PIN'}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 transition-colors hover:text-slate-700"
            >
              {showPin ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Nút chính */}
        <div className="pt-2">
          {isGenerating ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white opacity-90"
              >
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="whitespace-nowrap">Đang soạn thảo...</span>
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span className="whitespace-nowrap">Dừng</span>
              </button>
            </div>
          ) : (
            <button
              type="submit"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <Sparkles className="h-4 w-4" />
              <span className="whitespace-nowrap">Tạo tài liệu bằng AI</span>
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
