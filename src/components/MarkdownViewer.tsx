import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy } from 'lucide-react';

interface MarkdownViewerProps {
  content: string;
}

function extractTextFromChildren(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromChildren).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    return extractTextFromChildren(
      (node as { props?: { children?: ReactNode } }).props?.children
    );
  }
  return '';
}

function formatLanguageLabel(className?: string): string {
  if (!className) return 'Mã nguồn';
  const match = className.match(/language-([a-zA-Z0-9_+-]+)/);
  if (!match) return 'Mã nguồn';
  const lang = match[1].toLowerCase();
  const labels: Record<string, string> = {
    py: 'Python',
    python: 'Python',
    cpp: 'C++',
    c: 'C',
    js: 'JavaScript',
    javascript: 'JavaScript',
    ts: 'TypeScript',
    typescript: 'TypeScript',
    sql: 'SQL',
    html: 'HTML',
    css: 'CSS',
    pascal: 'Pascal',
    json: 'JSON',
    bash: 'Shell',
    sh: 'Shell',
    text: 'Văn bản',
    plaintext: 'Văn bản',
  };
  return labels[lang] ?? lang.toUpperCase();
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const rawCode = extractTextFromChildren(children).replace(/\n$/, '');
  const langLabel = formatLanguageLabel(className);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure silently
    }
  };

  return (
    <div className="my-5 overflow-hidden rounded-lg border border-slate-800 bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-700/80 bg-slate-800/80 px-4 py-2">
        <span className="font-mono text-xs font-medium text-slate-300">
          {langLabel}
        </span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Đã sao chép</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Sao chép mã</span>
            </>
          )}
        </button>
      </div>
      <div className="doc-scroll overflow-x-auto p-4">
        <pre className="m-0 font-mono text-[13px] leading-relaxed">
          <code className={className}>{children}</code>
        </pre>
      </div>
    </div>
  );
}

function isSafeHref(href?: string): boolean {
  if (!href) return false;
  try {
    const parsed = new URL(href, window.location.origin);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

export function MarkdownViewer({ content }: MarkdownViewerProps) {
  return (
    <article className="max-w-[78ch] text-[15px] leading-[1.7] text-slate-800">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-7 mb-3 border-b border-slate-200 pb-2 text-xl font-bold tracking-tight text-slate-900 first:mt-0 sm:text-2xl">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-6 mb-2.5 text-lg font-bold tracking-tight text-blue-900 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-5 mb-2 text-base font-semibold text-slate-900">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mt-4 mb-1.5 text-[15px] font-semibold text-slate-800">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="my-2.5 whitespace-pre-wrap text-slate-800">{children}</p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-900">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-slate-700">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="my-2.5 list-disc space-y-1.5 pl-6 text-slate-800 marker:text-slate-400">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2.5 list-decimal space-y-1.5 pl-6 text-slate-800 marker:font-medium marker:text-slate-500">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-0.5 leading-[1.65]">{children}</li>,
          hr: () => <hr className="my-6 border-t border-slate-200" />,
          blockquote: ({ children }) => (
            <blockquote className="my-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 italic">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="doc-scroll my-5 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-[13.5px] leading-relaxed tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-blue-50/80 text-slate-900">{children}</thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-slate-200 bg-white">{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="transition-colors hover:bg-slate-50/70">{children}</tr>
          ),
          th: ({ children }) => (
            <th className="border-r border-b border-slate-200 px-3 py-2.5 text-left font-semibold text-slate-900 last:border-r-0">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-r border-slate-200 px-3 py-2.5 align-top text-slate-800 last:border-r-0">
              {children}
            </td>
          ),
          pre: ({ children }) => {
            const child = Array.isArray(children) ? children[0] : children;
            if (child && typeof child === 'object' && 'props' in child) {
              const codeProps = (
                child as { props?: { className?: string; children?: ReactNode } }
              ).props;
              return (
                <CodeBlock className={codeProps?.className}>
                  {codeProps?.children}
                </CodeBlock>
              );
            }
            return <CodeBlock>{children}</CodeBlock>;
          },
          code: ({ className, children }) => {
            const isBlock = Boolean(className?.includes('language-'));
            if (isBlock) {
              return <code className={className}>{children}</code>;
            }
            return (
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-blue-900">
                {children}
              </code>
            );
          },
          a: ({ href, children }) => {
            if (!isSafeHref(href)) {
              return <span>{children}</span>;
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </article>
  );
}
