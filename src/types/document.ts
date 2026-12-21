export type DocumentTypeId =
  | 'lesson_plan_5512'
  | 'skkn'
  | 'teaching_plan'
  | 'exam';

export interface DocumentTypeConfig {
  id: DocumentTypeId;
  label: string;
  shortLabel: string;
  subtitle: string;
  showDuration: boolean;
  durationLabel: string;
  durationPlaceholder: string;
  titleLabel: string;
  titlePlaceholder: string;
  notesLabel: string;
  notesPlaceholder: string;
  notesHint?: string;
  outline: Array<{ heading: string; detail: string }>;
  sample: {
    subject: string;
    grade: string;
    title: string;
    duration: string;
    notes: string;
  };
}

export interface GenerateDocumentPayload {
  docType: DocumentTypeId;
  subject: string;
  grade: string;
  title: string;
  duration?: string;
  notes?: string;
  pin?: string;
}

export const DOCUMENT_TYPES: DocumentTypeConfig[] = [
  {
    id: 'lesson_plan_5512',
    label: 'Kế hoạch bài dạy (Giáo án chuẩn Công văn 5512)',
    shortLabel: 'Giáo án 5512',
    subtitle: 'Đủ I. Mục tiêu, II. Thiết bị & học liệu, III. Tiến trình 4 hoạt động (mỗi hoạt động đủ a, b, c, d).',
    showDuration: true,
    durationLabel: 'Số tiết / Thời lượng',
    durationPlaceholder: 'Ví dụ: 2 tiết (90 phút)',
    titleLabel: 'Tên bài học',
    titlePlaceholder: 'Ví dụ: Câu lệnh lặp for trong Python',
    notesLabel: 'Yêu cầu bổ sung / Mục tiêu đặc thù',
    notesPlaceholder:
      'Ví dụ: Học sinh học trên phòng máy, kết hợp bài tập thực hành tính tổng và vẽ hình đơn giản; có phân hóa học sinh khá giỏi.',
    outline: [
      {
        heading: 'I. Mục tiêu',
        detail: 'Kiến thức, năng lực đặc thù, năng lực chung và phẩm chất.',
      },
      {
        heading: 'II. Thiết bị dạy học và học liệu',
        detail: 'Phân rõ chuẩn bị của giáo viên và học sinh.',
      },
      {
        heading: 'III. Tiến trình dạy học (4 hoạt động)',
        detail: 'Khởi động · Hình thành kiến thức mới · Luyện tập · Vận dụng (đủ a, b, c, d).',
      },
      {
        heading: 'IV. Phụ lục & Rút kinh nghiệm',
        detail: 'Phiếu học tập, câu hỏi thảo luận và phần ghi chép sau giờ dạy.',
      },
    ],
    sample: {
      subject: 'Tin học',
      grade: '10',
      title: 'Câu lệnh lặp for trong Python',
      duration: '2 tiết (90 phút)',
      notes:
        'Dạy theo bộ sách Kết nối tri thức (hoặc tương đương), có thực hành trên phòng máy. Yêu cầu học sinh viết được chương trình tính tổng dãy số và in bảng cửu chương. Có câu hỏi phân hóa cho học sinh khá giỏi.',
    },
  },
  {
    id: 'skkn',
    label: 'Sáng kiến kinh nghiệm (SKKN)',
    shortLabel: 'Sáng kiến KN',
    subtitle: 'Cấu trúc 3 phần chuẩn: Đặt vấn đề, Nội dung (cơ sở, thực trạng, giải pháp, hiệu quả), Kết luận & kiến nghị.',
    showDuration: false,
    durationLabel: 'Thời lượng',
    durationPlaceholder: '',
    titleLabel: 'Tên đề tài SKKN',
    titlePlaceholder: 'Ví dụ: Ứng dụng học tập qua dự án nâng cao kỹ năng lập trình Python cho học sinh lớp 10',
    notesLabel: 'Yêu cầu bổ sung / Số liệu thực nghiệm',
    notesPlaceholder:
      'Nhập số liệu thực tế lớp thực nghiệm/đối chứng nếu có (VD: trước tác động 12/40 HS khá giỏi, sau tác động 28/40 HS khá giỏi). Nếu chưa có, hệ thống sẽ để trống [Điền số liệu thực tế].',
    notesHint: 'Hệ thống tuyệt đối không tự bịa số liệu thống kê nếu bạn để trống.',
    outline: [
      {
        heading: 'Phần I. Đặt vấn đề',
        detail: 'Lý do chọn đề tài, mục đích, đối tượng, phạm vi và phương pháp nghiên cứu.',
      },
      {
        heading: 'Phần II. Nội dung',
        detail: 'Cơ sở lý luận, thực trạng, hệ thống giải pháp kèm ví dụ minh họa và bảng hiệu quả trước/sau.',
      },
      {
        heading: 'Phần III. Kết luận và kiến nghị',
        detail: 'Kết luận, bài học kinh nghiệm, khả năng nhân rộng và đề xuất thực tiễn.',
      },
      {
        heading: 'Tài liệu tham khảo',
        detail: 'Danh mục văn bản và tài liệu chuyên môn liên quan cần rà soát.',
      },
    ],
    sample: {
      subject: 'Tin học',
      grade: '10',
      title: 'Tổ chức học tập theo trạm kết hợp bài tập trực quan nhằm nâng cao hiệu quả dạy học chủ đề Lập trình Python',
      duration: '',
      notes:
        'Đối tượng: 2 lớp 10 (mỗi lớp 40 học sinh). Nếu chưa có số liệu thực nghiệm hãy giữ nguyên chỗ trống [Điền số liệu thực tế] để tôi bổ sung sau khi chấm khảo sát.',
    },
  },
  {
    id: 'teaching_plan',
    label: 'Kế hoạch dạy học / Tổ chuyên môn',
    shortLabel: 'Kế hoạch DH',
    subtitle: 'Phân phối chương trình chi tiết dạng bảng, kế hoạch kiểm tra đánh giá và giải pháp thực hiện.',
    showDuration: true,
    durationLabel: 'Số tiết / Thời lượng',
    durationPlaceholder: 'Ví dụ: Năm học 2026–2027 (35 tuần, 70 tiết)',
    titleLabel: 'Tên kế hoạch / Chủ đề năm học',
    titlePlaceholder: 'Ví dụ: Kế hoạch dạy học môn Tin học khối 11 định hướng Khoa học máy tính',
    notesLabel: 'Yêu cầu bổ sung / Đặc thù nhà trường',
    notesPlaceholder:
      'Ví dụ: Định hướng Khoa học máy tính, 2 phòng máy thực hành, lồng ghép sinh hoạt chuyên môn theo nghiên cứu bài học và bồi dưỡng học sinh giỏi.',
    outline: [
      {
        heading: 'I. Đặc điểm tình hình',
        detail: 'Quy mô lớp học, đội ngũ giáo viên, thiết bị và phòng học bộ môn.',
      },
      {
        heading: 'II. Mục tiêu và chỉ tiêu chất lượng',
        detail: 'Phân định rõ chỉ tiêu học tập, thi học sinh giỏi và chuyển đổi số.',
      },
      {
        heading: 'III. Phân phối chương trình',
        detail: 'Bảng chi tiết theo tuần, bài học, số tiết, thiết bị và yêu cầu cần đạt.',
      },
      {
        heading: 'IV. Kiểm tra, đánh giá & Tổ chức thực hiện',
        detail: 'Lịch kiểm tra định kỳ, nhiệm vụ trọng tâm và khối chữ ký phê duyệt.',
      },
    ],
    sample: {
      subject: 'Tin học',
      grade: '11',
      title: 'Kế hoạch dạy học môn Tin học lớp 11 (Học kì I)',
      duration: '18 tuần (36 tiết)',
      notes:
        'Định hướng Khoa học máy tính, có 2 phòng máy tính kết nối Internet. Bổ sung kế hoạch sinh hoạt chuyên môn theo nghiên cứu bài học và lịch kiểm tra giữa kỳ, cuối kỳ.',
    },
  },
  {
    id: 'exam',
    label: 'Đề kiểm tra trắc nghiệm & tự luận (kèm đáp án & ma trận)',
    shortLabel: 'Đề kiểm tra',
    subtitle: 'Đủ Ma trận đề, Bản đặc tả, Đề kiểm tra theo 3 mức độ (NB, TH, VD) và Bảng đáp án/Biểu điểm.',
    showDuration: true,
    durationLabel: 'Thời gian làm bài',
    durationPlaceholder: 'Ví dụ: 45 phút',
    titleLabel: 'Tên kỳ kiểm tra / Chủ đề',
    titlePlaceholder: 'Ví dụ: Kiểm tra giữa học kì I — Hệ điều hành và Lập trình cơ bản',
    notesLabel: 'Yêu cầu bổ sung / Cấu trúc điểm',
    notesPlaceholder:
      'Ví dụ: 7 điểm trắc nghiệm (gồm nhiều lựa chọn và Đúng/Sai) + 3 điểm tự luận (viết đoạn chương trình Python). Đảm bảo chuẩn GDPT 2018.',
    outline: [
      {
        heading: 'Phần 1. Ma trận đề kiểm tra',
        detail: 'Bảng phân bổ số câu và điểm theo mức độ Nhận biết, Thông hiểu, Vận dụng.',
      },
      {
        heading: 'Phần 2. Bản đặc tả đề kiểm tra',
        detail: 'Mô tả yêu cầu cần đạt gắn với từng câu hỏi và mức độ tư duy.',
      },
      {
        heading: 'Phần 3. Đề kiểm tra chính thức',
        detail: 'Phần trắc nghiệm khách quan và phần tự luận rõ ràng, chuẩn mực.',
      },
      {
        heading: 'Phần 4. Đáp án & Hướng dẫn chấm',
        detail: 'Bảng đáp án nhanh và biểu điểm chi tiết từng bước (tổng 10,0 điểm).',
      },
    ],
    sample: {
      subject: 'Tin học',
      grade: '10',
      title: 'Kiểm tra cuối học kì I — Lập trình Python cơ bản',
      duration: '45 phút',
      notes:
        'Cấu trúc 7 điểm trắc nghiệm (16 câu nhiều lựa chọn = 4 điểm, 3 câu Đúng/Sai mỗi câu 4 ý = 3 điểm) + 3 điểm tự luận (2 bài tập viết/đọc hiểu chương trình Python). Tổng điểm đúng 10,0.',
    },
  },
];

export const SUBJECT_SUGGESTIONS = [
  'Tin học',
  'Toán học',
  'Ngữ văn',
  'Vật lí',
  'Hóa học',
  'Sinh học',
  'Lịch sử',
  'Địa lí',
  'Tiếng Anh',
  'Giáo dục kinh tế và pháp luật',
  'Công nghệ',
  'Giáo dục thể chất',
];

export const GRADE_QUICK_OPTIONS = ['10', '11', '12'];

export function getDocumentTypeConfig(id: DocumentTypeId): DocumentTypeConfig {
  return DOCUMENT_TYPES.find((item) => item.id === id) ?? DOCUMENT_TYPES[0];
}
