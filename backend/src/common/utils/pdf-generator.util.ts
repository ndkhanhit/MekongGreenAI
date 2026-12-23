import PDFDocument = require('pdfkit');
import { PassThrough, Readable } from 'stream';

export interface PayslipPdfDocumentInput {
  companyName?: string;
  month: number;
  year: number;
  employeeCode: string;
  fullName: string;
  email: string;
  department: string;
  jobTitle?: string;
  workingDays: number;
  standardWorkingDays: number;
  baseSalary: number;
  allowances: number;
  overtimeHours: number;
  overtimePay: number;
  grossSalary: number;
  bhxhAmount: number;
  bhytAmount: number;
  bhtnAmount: number;
  totalInsurance: number;
  personalDeduction: number;
  dependentDeduction: number;
  taxableIncome: number;
  personalIncomeTax: number;
  netSalary: number;
  userPassword?: string;
  ownerPassword?: string;
}

export class PdfGeneratorUtil {
  private static formatCurrency(amount: number): string {
    return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount || 0))} VND`;
  }

  /**
   * Normalizes Vietnamese diacritics for standard PDF Type1 Helvetica encoding.
   */
  private static toSafePdfText(input: string): string {
    return (input || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');
  }

  /**
   * Renders a structured Payslip into a PDF stream using PDFKit,
   * applying standard PDF password encryption when userPassword is provided.
   */
  public static createPayslipPdfStream(
    data: PayslipPdfDocumentInput,
  ): Readable {
    const stream = new PassThrough();

    const docOptions: Record<string, any> = {
      size: 'A4',
      margin: 48,
      info: {
        Title: `Payslip_${data.employeeCode}_${data.month}_${data.year}`,
        Author: data.companyName || 'MEGA HRIS System',
        Subject: `Monthly Confidential Payslip ${data.month}/${data.year}`,
      },
    };

    if (data.userPassword) {
      docOptions.userPassword = data.userPassword;
      docOptions.ownerPassword =
        data.ownerPassword || `${data.userPassword}_HR_OWNER`;
      docOptions.permissions = {
        printing: 'highResolution',
        modifying: false,
        copying: false,
        annotating: false,
      };
    }

    const PDFDocConstructor: any =
      (PDFDocument as any).default || PDFDocument;
    const doc = new PDFDocConstructor(docOptions);
    doc.pipe(stream);

    // Header
    doc
      .fontSize(18)
      .text(this.toSafePdfText(data.companyName || 'MEKONG GREEN AI - MEGA HRIS'), {
        align: 'center',
      })
      .moveDown(0.3);

    doc
      .fontSize(14)
      .text(`PHIEU LUONG CA NHAN BAO MAT - KY LUONG THANG ${data.month}/${data.year}`, {
        align: 'center',
      })
      .moveDown(1);

    // Thong tin nhan vien
    doc.fontSize(10);
    doc.text(`Ma nhan vien: ${this.toSafePdfText(data.employeeCode)}`);
    doc.text(`Ho va ten: ${this.toSafePdfText(data.fullName)}`);
    doc.text(`Email cong ty: ${this.toSafePdfText(data.email)}`);
    doc.text(
      `Phong ban: ${this.toSafePdfText(data.department)} | Chuc danh: ${this.toSafePdfText(
        data.jobTitle || 'Nhan vien',
      )}`,
    );
    doc.text(
      `Ngay cong thuc te: ${data.workingDays} / ${data.standardWorkingDays} ngay chuan`,
    );
    doc.moveDown(1);

    // Thu nhap
    doc.fontSize(12).text('1. CAC KHOAN THU NHAP (GROSS)', { underline: true });
    doc.moveDown(0.4).fontSize(10);
    doc.text(`Luong co ban: ${this.formatCurrency(data.baseSalary)}`);
    doc.text(`Phu cap dinh ky: ${this.formatCurrency(data.allowances)}`);
    doc.text(
      `Luong lam them gio (${data.overtimeHours} gio OT): ${this.formatCurrency(data.overtimePay)}`,
    );
    doc
      .fontSize(11)
      .text(`TONG THU NHAP GROSS: ${this.formatCurrency(data.grossSalary)}`)
      .moveDown(1);

    // Khau tru
    doc
      .fontSize(12)
      .text('2. KHAU TRU BAO HIEM & THUE TNCN', {
        underline: true,
      });
    doc.moveDown(0.4).fontSize(10);
    doc.text(`Bao hiem xa hoi (BHXH 8%): -${this.formatCurrency(data.bhxhAmount)}`);
    doc.text(`Bao hiem y te (BHYT 1.5%): -${this.formatCurrency(data.bhytAmount)}`);
    doc.text(
      `Bao hiem that nghiep (BHTN 1%): -${this.formatCurrency(data.bhtnAmount)}`,
    );
    doc.text(
      `Tong bao hiem bat buoc: -${this.formatCurrency(data.totalInsurance)}`,
    );
    doc.text(
      `Giam tru ban than: ${this.formatCurrency(data.personalDeduction)}`,
    );
    doc.text(
      `Giam tru nguoi phu thuoc: ${this.formatCurrency(data.dependentDeduction)}`,
    );
    doc.text(`Thu nhap tinh thue: ${this.formatCurrency(data.taxableIncome)}`);
    doc.text(
      `Thue thu nhap ca nhan (TNCN): -${this.formatCurrency(data.personalIncomeTax)}`,
    );
    doc.moveDown(1);

    // Thuc linh
    doc
      .fontSize(14)
      .text(`LUONG THUC LINH (NET): ${this.formatCurrency(data.netSalary)}`, {
        align: 'right',
      })
      .moveDown(1.5);

    doc
      .fontSize(8)
      .fillColor('#64748b')
      .text(
        'Tai lieu nay duoc he thong MEGA HRIS tao tu dong va ma hoa bang mat khau ca nhan (mac dinh la So CCCD hoac Ngay sinh DDMMYYYY).',
        { align: 'center' },
      );

    doc.end();
    return stream;
  }

  public static async renderPayslipPdfBuffer(
    data: PayslipPdfDocumentInput,
  ): Promise<Buffer> {
    const stream = this.createPayslipPdfStream(data);
    const chunks: Buffer[] = [];
    return new Promise((resolve, reject) => {
      stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  }
}
