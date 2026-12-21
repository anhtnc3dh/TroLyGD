import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';

const BODY_FONT = 'Times New Roman';
const CODE_FONT = 'Courier New';

// Standard Vietnamese administrative A4 margins (NĐ 30/2020/NĐ-CP) in twips (1 cm ≈ 567 twips)
const MARGIN_TOP = 1134; // 2 cm
const MARGIN_BOTTOM = 1134; // 2 cm
const MARGIN_LEFT = 1701; // 3 cm
const MARGIN_RIGHT = 850; // 1.5 cm

const TABLE_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: 'CBD5E1',
};

const CODE_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: 'CBD5E1',
};

interface InlineStyleState {
  bold?: boolean;
  italics?: boolean;
  size?: number;
  color?: string;
}

function parseInlineRuns(
  rawText: string,
  baseStyle: InlineStyleState = {}
): TextRun[] {
  const normalized = rawText.replace(/<br\s*\/?>/gi, '\n');
  const lines = normalized.split('\n');
  const runs: TextRun[] = [];

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      runs.push(new TextRun({ break: 1, font: BODY_FONT }));
    }

    const tokenRegex =
      /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|__[^_]+__|_[^_\n]+_)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        runs.push(
          new TextRun({
            text: line.slice(lastIndex, match.index),
            font: BODY_FONT,
            size: baseStyle.size ?? 24,
            bold: baseStyle.bold,
            italics: baseStyle.italics,
            color: baseStyle.color ?? '0F172A',
          })
        );
      }

      const token = match[0];
      if (token.startsWith('***') && token.endsWith('***')) {
        runs.push(
          new TextRun({
            text: token.slice(3, -3),
            font: BODY_FONT,
            size: baseStyle.size ?? 24,
            bold: true,
            italics: true,
            color: baseStyle.color ?? '0F172A',
          })
        );
      } else if (
        (token.startsWith('**') && token.endsWith('**')) ||
        (token.startsWith('__') && token.endsWith('__'))
      ) {
        runs.push(
          new TextRun({
            text: token.slice(2, -2),
            font: BODY_FONT,
            size: baseStyle.size ?? 24,
            bold: true,
            italics: baseStyle.italics,
            color: baseStyle.color ?? '0F172A',
          })
        );
      } else if (
        (token.startsWith('*') && token.endsWith('*')) ||
        (token.startsWith('_') && token.endsWith('_'))
      ) {
        runs.push(
          new TextRun({
            text: token.slice(1, -1),
            font: BODY_FONT,
            size: baseStyle.size ?? 24,
            bold: baseStyle.bold,
            italics: true,
            color: baseStyle.color ?? '0F172A',
          })
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        runs.push(
          new TextRun({
            text: token.slice(1, -1),
            font: CODE_FONT,
            size: Math.max(20, (baseStyle.size ?? 24) - 2),
            bold: baseStyle.bold,
            color: '1E3A8A',
            shading: {
              type: ShadingType.CLEAR,
              fill: 'F1F5F9',
              color: 'auto',
            },
          })
        );
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      runs.push(
        new TextRun({
          text: line.slice(lastIndex),
          font: BODY_FONT,
          size: baseStyle.size ?? 24,
          bold: baseStyle.bold,
          italics: baseStyle.italics,
          color: baseStyle.color ?? '0F172A',
        })
      );
    }
  });

  if (runs.length === 0) {
    runs.push(new TextRun({ text: '', font: BODY_FONT, size: baseStyle.size ?? 24 }));
  }

  return runs;
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('-')) return false;
  const cleaned = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  const parts = cleaned.split('|');
  return parts.length >= 1 && parts.every((cell) => /^\s*:?-{2,}:?\s*$/.test(cell));
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function createDocxTable(rows: string[][], hasHeader: boolean): Table {
  const maxCols = Math.max(...rows.map((r) => r.length), 1);
  const colWidthPct = Math.floor(10000 / maxCols);

  const tableRows = rows.map((row, rowIndex) => {
    const isHeaderRow = hasHeader && rowIndex === 0;
    const cells: TableCell[] = [];

    for (let col = 0; col < maxCols; col++) {
      const cellText = row[col] ?? '';
      const cellParagraphs = cellText
        .split(/<br\s*\/?>/gi)
        .map(
          (segment) =>
            new Paragraph({
              children: parseInlineRuns(segment.trim(), {
                bold: isHeaderRow,
                size: 22,
                color: isHeaderRow ? '0F172A' : '1E293B',
              }),
              alignment: isHeaderRow ? AlignmentType.CENTER : AlignmentType.LEFT,
              spacing: { before: 40, after: 40, line: 276 },
            })
        );

      cells.push(
        new TableCell({
          width: { size: colWidthPct, type: WidthType.PERCENTAGE },
          shading: isHeaderRow
            ? {
                type: ShadingType.CLEAR,
                fill: 'EFF6FF',
                color: 'auto',
              }
            : undefined,
          margins: {
            top: 80,
            bottom: 80,
            left: 110,
            right: 110,
          },
          borders: {
            top: TABLE_BORDER,
            bottom: TABLE_BORDER,
            left: TABLE_BORDER,
            right: TABLE_BORDER,
          },
          children: cellParagraphs.length > 0 ? cellParagraphs : [new Paragraph('')],
        })
      );
    }

    return new TableRow({
      tableHeader: isHeaderRow,
      cantSplit: true,
      children: cells,
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: TABLE_BORDER,
      bottom: TABLE_BORDER,
      left: TABLE_BORDER,
      right: TABLE_BORDER,
      insideHorizontal: TABLE_BORDER,
      insideVertical: TABLE_BORDER,
    },
    rows: tableRows,
  });
}

function createCodeBlockTable(codeLines: string[], language: string): Table {
  const paragraphs: Paragraph[] = [];

  if (language) {
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: language.toUpperCase(),
            font: CODE_FONT,
            size: 16,
            bold: true,
            color: '475569',
          }),
        ],
        spacing: { before: 20, after: 60 },
      })
    );
  }

  for (const codeLine of codeLines) {
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: codeLine.length > 0 ? codeLine : ' ',
            font: CODE_FONT,
            size: 19,
            color: '0F172A',
          }),
        ],
        spacing: { before: 0, after: 20, line: 240 },
      })
    );
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        cantSplit: false,
        children: [
          new TableCell({
            shading: {
              type: ShadingType.CLEAR,
              fill: 'F8FAFC',
              color: 'auto',
            },
            margins: {
              top: 100,
              bottom: 100,
              left: 160,
              right: 160,
            },
            borders: {
              top: CODE_BORDER,
              bottom: CODE_BORDER,
              left: { style: BorderStyle.SINGLE, size: 12, color: '1D4ED8' },
              right: CODE_BORDER,
            },
            children: paragraphs,
          }),
        ],
      }),
    ],
  });
}

function markdownToDocxChildren(markdown: string): Array<Paragraph | Table> {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const children: Array<Paragraph | Table> = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      children.push(createCodeBlockTable(codeLines, lang));
      children.push(new Paragraph({ spacing: { after: 120 } }));
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const tableRows: string[][] = [splitTableRow(trimmed)];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim().length > 0) {
        if (!isTableSeparatorLine(lines[i])) {
          tableRows.push(splitTableRow(lines[i]));
        }
        i++;
      }
      children.push(createDocxTable(tableRows, true));
      children.push(new Paragraph({ spacing: { after: 140 } }));
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      children.push(
        new Paragraph({
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
          },
          spacing: { before: 120, after: 120 },
        })
      );
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();

      const headingConfig =
        level === 1
          ? {
              heading: HeadingLevel.HEADING_1,
              size: 30,
              color: '0F172A',
              before: 240,
              after: 120,
              alignment: AlignmentType.LEFT,
            }
          : level === 2
          ? {
              heading: HeadingLevel.HEADING_2,
              size: 27,
              color: '1E3A8A',
              before: 200,
              after: 100,
              alignment: AlignmentType.LEFT,
            }
          : level === 3
          ? {
              heading: HeadingLevel.HEADING_3,
              size: 25,
              color: '0F172A',
              before: 160,
              after: 80,
              alignment: AlignmentType.LEFT,
            }
          : {
              heading: HeadingLevel.HEADING_4,
              size: 24,
              color: '334155',
              before: 120,
              after: 60,
              alignment: AlignmentType.LEFT,
            };

      children.push(
        new Paragraph({
          heading: headingConfig.heading,
          keepNext: true,
          alignment: headingConfig.alignment,
          spacing: { before: headingConfig.before, after: headingConfig.after, line: 276 },
          children: parseInlineRuns(text, {
            bold: true,
            size: headingConfig.size,
            color: headingConfig.color,
          }),
        })
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteText = trimmed.replace(/^>\s?/, '');
      children.push(
        new Paragraph({
          indent: { left: 420 },
          shading: {
            type: ShadingType.CLEAR,
            fill: 'F8FAFC',
            color: 'auto',
          },
          spacing: { before: 80, after: 80, line: 300 },
          children: parseInlineRuns(quoteText, {
            italics: true,
            size: 23,
            color: '334155',
          }),
        })
      );
      i++;
      continue;
    }

    // Unordered list item
    const bulletMatch = line.match(/^(\s*)[-*+]\s+(.+)$/);
    if (bulletMatch) {
      const indentLevel = Math.min(Math.floor(bulletMatch[1].length / 2), 3);
      const itemText = bulletMatch[2].trim();
      children.push(
        new Paragraph({
          bullet: { level: indentLevel },
          spacing: { before: 40, after: 60, line: 300 },
          children: parseInlineRuns(itemText, { size: 24, color: '0F172A' }),
        })
      );
      i++;
      continue;
    }

    // Ordered list item
    const orderedMatch = line.match(/^(\s*)(\d+[.)])\s+(.+)$/);
    if (orderedMatch) {
      const indentSpaces = Math.min(Math.floor(orderedMatch[1].length / 2), 3);
      const marker = orderedMatch[2];
      const itemText = orderedMatch[3].trim();
      children.push(
        new Paragraph({
          indent: { left: 360 + indentSpaces * 320, hanging: 240 },
          spacing: { before: 40, after: 60, line: 300 },
          children: [
            new TextRun({
              text: `${marker} `,
              font: BODY_FONT,
              size: 24,
              bold: true,
              color: '0F172A',
            }),
            ...parseInlineRuns(itemText, { size: 24, color: '0F172A' }),
          ],
        })
      );
      i++;
      continue;
    }

    // Regular paragraph
    children.push(
      new Paragraph({
        spacing: { before: 40, after: 100, line: 312 },
        alignment: AlignmentType.JUSTIFIED,
        children: parseInlineRuns(trimmed, { size: 24, color: '0F172A' }),
      })
    );
    i++;
  }

  return children;
}

function buildSafeFileName(title: string): string {
  const cleaned = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 64);

  return `${cleaned || 'tai_lieu_giao_duc'}.docx`;
}

export async function exportMarkdownToDocx(
  markdown: string,
  title: string
): Promise<void> {
  const children = markdownToDocxChildren(markdown);

  const doc = new Document({
    creator: 'Trợ Lý Giáo Dục AI',
    title: title || 'Tài liệu giảng dạy',
    description: 'Tài liệu hỗ trợ giáo viên soạn thảo tự động',
    styles: {
      default: {
        document: {
          run: {
            font: BODY_FONT,
            size: 24,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips (21 cm)
              height: 16838, // A4 height in twips (29.7 cm)
            },
            margin: {
              top: MARGIN_TOP,
              bottom: MARGIN_BOTTOM,
              left: MARGIN_LEFT,
              right: MARGIN_RIGHT,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 80 },
                children: [
                  new TextRun({
                    text: 'Nội dung do AI hỗ trợ tạo — giáo viên cần rà soát chuyên môn trước khi sử dụng.  |  Trang ',
                    font: BODY_FONT,
                    size: 18,
                    italics: true,
                    color: '64748B',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: BODY_FONT,
                    size: 18,
                    color: '64748B',
                  }),
                  new TextRun({
                    text: ' / ',
                    font: BODY_FONT,
                    size: 18,
                    color: '64748B',
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: BODY_FONT,
                    size: 18,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const fileName = buildSafeFileName(title);
  try {
    saveAs(blob, fileName);
  } catch {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
