import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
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
import { MeetingMinuteRecord } from '../../common/database/v3-store.service';

const FONT = 'Times New Roman';
const COLOR_NAVY = '1B365D';
const COLOR_GREEN = '0D7C3E';
const COLOR_RED = 'B91C1C';
const COLOR_MUTED = '475569';

function formatVietnameseDate(isoDate: string): string {
  const parts = (isoDate || '').split('-');
  if (parts.length !== 3) {
    const now = new Date();
    return `ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;
  }
  const [y, m, d] = parts;
  return `ngày ${Number(d)} tháng ${Number(m)} năm ${y}`;
}

function formatDeadline(isoDate?: string): string {
  if (!isoDate) return 'Theo kế hoạch';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const CELL_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '94A3B8' },
};

export async function generateMeetingDocxBuffer(
  meeting: MeetingMinuteRecord,
): Promise<Buffer> {
  const vnDate = formatVietnameseDate(meeting.meetingDate);

  // Header 2-column table: Company Name vs Republic Motto
  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 46, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: 'MG • Mekong Green AI',
                    bold: true,
                    size: 24,
                    font: FONT,
                    color: COLOR_GREEN,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 20 },
                children: [
                  new TextRun({
                    text: 'CÔNG TY TNHH CÔNG NGHỆ',
                    bold: true,
                    size: 22,
                    font: FONT,
                    color: COLOR_GREEN,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 60 },
                children: [
                  new TextRun({
                    text: 'MEKONG GREEN AI',
                    bold: true,
                    size: 22,
                    font: FONT,
                    color: COLOR_GREEN,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: '───────────────',
                    size: 18,
                    font: FONT,
                    color: COLOR_GREEN,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `Số: ${meeting.code || '.../BB-MGAI'}`,
                    size: 22,
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 54, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 30 },
                children: [
                  new TextRun({
                    text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
                    bold: true,
                    size: 22,
                    font: FONT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: 'Độc lập - Tự do - Hạnh phúc',
                    bold: true,
                    size: 24,
                    font: FONT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 80 },
                children: [
                  new TextRun({
                    text: '────────────────────────',
                    size: 18,
                    font: FONT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `Long Xuyên, ${vnDate}`,
                    italics: true,
                    size: 22,
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // Contact line
  const contactLine = new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 180 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
    },
    children: [
      new TextRun({
        text: 'Địa chỉ: 183 Hà Huy Tập, Long Xuyên, An Giang  •  ĐT/Zalo: 0858.300.789  •  Website: www.megatechaiag.com',
        italics: true,
        size: 19,
        font: FONT,
        color: COLOR_MUTED,
      }),
    ],
  });

  // Title
  const titleParagraphs = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({
          text: 'BIÊN BẢN HỌP',
          bold: true,
          size: 30,
          font: FONT,
          color: COLOR_NAVY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: meeting.title,
          bold: true,
          size: 24,
          font: FONT,
        }),
      ],
    }),
  ];

  // Time & Location
  const timeText =
    meeting.startTime || meeting.endTime
      ? `Từ ${meeting.startTime || '08:30'} đến ${meeting.endTime || '11:00'}, ${vnDate}.`
      : `${vnDate.charAt(0).toUpperCase()}${vnDate.slice(1)}.`;

  const metaParagraphs = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({ text: 'Thời gian: ', bold: true, italics: true, size: 24, font: FONT }),
        new TextRun({ text: timeText, size: 24, font: FONT }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({ text: 'Địa điểm: ', bold: true, italics: true, size: 24, font: FONT }),
        new TextRun({ text: meeting.location, size: 24, font: FONT }),
      ],
    }),
  ];

  // Section I: Thành phần tham dự
  const sectionI: Paragraph[] = [
    new Paragraph({
      spacing: { before: 100, after: 100 },
      children: [
        new TextRun({
          text: 'I. THÀNH PHẦN THAM DỰ',
          bold: true,
          size: 24,
          font: FONT,
          color: COLOR_NAVY,
        }),
      ],
    }),
  ];

  const participantRows: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: 'Chủ trì:', value: meeting.chairperson, highlight: true },
    ...(meeting.directorRep
      ? [{ label: 'Đại diện Ban Giám đốc:', value: meeting.directorRep, highlight: true }]
      : []),
    ...(meeting.scientificAdvisor
      ? [{ label: 'Cố vấn khoa học:', value: meeting.scientificAdvisor, highlight: true }]
      : []),
    ...(meeting.secretary
      ? [{ label: 'Thư ký cuộc họp:', value: meeting.secretary, highlight: false }]
      : []),
    {
      label: 'Thành viên tham dự:',
      value: meeting.attendees.length ? `${meeting.attendees.join(', ')}.` : 'Đầy đủ các thành viên.',
      highlight: true,
    },
    ...(meeting.absentees.length
      ? [
          {
            label: 'Vắng mặt (có lý do):',
            value: `${meeting.absentees.join('; ')}.`,
            highlight: true,
          },
        ]
      : []),
  ];

  for (const row of participantRows) {
    sectionI.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: `•  ${row.label} `,
            bold: true,
            size: 23,
            font: FONT,
            color: row.highlight ? COLOR_RED : '000000',
          }),
          new TextRun({
            text: row.value,
            size: 23,
            font: FONT,
            color: row.highlight ? COLOR_RED : '000000',
          }),
        ],
      }),
    );
  }

  // Section II: Nội dung cuộc họp
  const sectionII: Paragraph[] = [
    new Paragraph({
      spacing: { before: 160, after: 100 },
      children: [
        new TextRun({
          text: 'II. NỘI DUNG CUỘC HỌP VÀ CÁC PHƯƠNG ÁN THỐNG NHẤT',
          bold: true,
          size: 24,
          font: FONT,
          color: COLOR_NAVY,
        }),
      ],
    }),
  ];

  for (const sec of meeting.sections) {
    sectionII.push(
      new Paragraph({
        spacing: { before: 100, after: 60 },
        children: [
          new TextRun({
            text: sec.title,
            bold: true,
            size: 24,
            font: FONT,
          }),
        ],
      }),
    );
    for (const item of sec.items) {
      sectionII.push(
        new Paragraph({
          indent: { left: 360 },
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 70 },
          children: [
            new TextRun({ text: '•  ', bold: true, size: 23, font: FONT }),
            ...(item.label
              ? [new TextRun({ text: `${item.label}: `, bold: true, size: 23, font: FONT })]
              : []),
            new TextRun({ text: item.content, size: 23, font: FONT }),
          ],
        }),
      );
    }
  }

  // Section III: Bảng phân công thực hiện
  const sectionIIITitle = new Paragraph({
    spacing: { before: 180, after: 120 },
    children: [
      new TextRun({
        text: 'III. BẢNG PHÂN CÔNG THỰC HIỆN',
        bold: true,
        size: 24,
        font: FONT,
        color: COLOR_NAVY,
      }),
    ],
  });

  const actionHeaderRow = new TableRow({
    tableHeader: true,
    children: [
      { text: 'STT', width: 7 },
      { text: 'Nội dung công việc', width: 25 },
      { text: 'Phụ trách', width: 18 },
      { text: 'Thời hạn', width: 13 },
      { text: 'Phương án / Kết quả yêu cầu', width: 37 },
    ].map(
      (col) =>
        new TableCell({
          width: { size: col.width, type: WidthType.PERCENTAGE },
          shading: { fill: COLOR_NAVY, type: ShadingType.CLEAR, color: 'auto' },
          borders: CELL_BORDER,
          margins: { top: 80, bottom: 80, left: 100, right: 100 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: col.text,
                  bold: true,
                  size: 22,
                  font: FONT,
                  color: 'FFFFFF',
                }),
              ],
            }),
          ],
        }),
    ),
  });

  const actionRows = meeting.actionItems.map(
    (item, idx) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 7, type: WidthType.PERCENTAGE },
            borders: CELL_BORDER,
            margins: { top: 70, bottom: 70, left: 80, right: 80 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: String(item.stt || idx + 1),
                    bold: true,
                    size: 22,
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 25, type: WidthType.PERCENTAGE },
            borders: CELL_BORDER,
            margins: { top: 70, bottom: 70, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [new TextRun({ text: item.taskTitle, size: 22, font: FONT })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 18, type: WidthType.PERCENTAGE },
            borders: CELL_BORDER,
            margins: { top: 70, bottom: 70, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [new TextRun({ text: item.assignees, size: 22, font: FONT })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 13, type: WidthType.PERCENTAGE },
            borders: CELL_BORDER,
            margins: { top: 70, bottom: 70, left: 80, right: 80 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: formatDeadline(item.deadline),
                    size: 21,
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 37, type: WidthType.PERCENTAGE },
            borders: CELL_BORDER,
            margins: { top: 70, bottom: 70, left: 100, right: 100 },
            children: [
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                children: [new TextRun({ text: item.expectedResult, size: 22, font: FONT })],
              }),
            ],
          }),
        ],
      }),
  );

  const actionTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [actionHeaderRow, ...actionRows],
  });

  // Closing line & Signatures
  const closingLine = new Paragraph({
    spacing: { before: 180, after: 180 },
    children: [
      new TextRun({
        text: 'Biên bản được lập xong và thông qua để làm căn cứ triển khai thực hiện./.',
        italics: true,
        size: 23,
        font: FONT,
      }),
    ],
  });

  const signatureTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'THƯ KÝ CUỘC HỌP', bold: true, size: 23, font: FONT }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 900 },
                children: [
                  new TextRun({ text: '(Ký, ghi rõ họ tên)', italics: true, size: 21, font: FONT }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: meeting.secretary || '',
                    bold: true,
                    size: 23,
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'CHỦ TỌA / ĐẠI DIỆN CÔNG TY',
                    bold: true,
                    size: 23,
                    font: FONT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 900 },
                children: [
                  new TextRun({
                    text: '(Ký, ghi rõ họ tên và đóng dấu)',
                    italics: true,
                    size: 21,
                    font: FONT,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: meeting.chairperson.split(',')[0] || '',
                    bold: true,
                    size: 23,
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const recipientsBlock = [
    new Paragraph({
      spacing: { before: 240, after: 40 },
      children: [
        new TextRun({ text: 'Nơi nhận:', bold: true, italics: true, size: 20, font: FONT }),
      ],
    }),
    ...['- Ban Giám đốc Công ty;', '- Các bộ phận liên quan;', '- Lưu: VT, Hồ sơ cuộc họp.'].map(
      (line) =>
        new Paragraph({
          spacing: { after: 20 },
          children: [new TextRun({ text: line, size: 20, font: FONT })],
        }),
    ),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, right: 900, bottom: 900, left: 1100 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Trang ', size: 20, font: FONT, color: COLOR_MUTED }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 20, font: FONT, color: COLOR_MUTED }),
                  new TextRun({ text: ' / ', size: 20, font: FONT, color: COLOR_MUTED }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 20, font: FONT, color: COLOR_MUTED }),
                ],
              }),
            ],
          }),
        },
        children: [
          headerTable,
          contactLine,
          ...titleParagraphs,
          ...metaParagraphs,
          ...sectionI,
          ...sectionII,
          sectionIIITitle,
          actionTable,
          closingLine,
          signatureTable,
          ...recipientsBlock,
        ],
      },
    ],
  });

  return Packer.toBuffer(doc);
}
