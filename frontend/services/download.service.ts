const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export interface DownloadPayslipParams {
  userId?: string;
  month: number;
  year: number;
  fallbackFilename?: string;
}

export class DownloadService {
  /**
   * Fetches the encrypted PDF Blob stream from /api/v1/payroll/my-payslip/download
   * and triggers a browser file download.
   */
  public static async downloadEncryptedPayslipPdf(
    params: DownloadPayslipParams,
  ): Promise<{ filename: string; passwordHint: string }> {
    const query = new URLSearchParams({
      month: String(params.month),
      year: String(params.year),
    });
    if (params.userId) {
      query.set('userId', params.userId);
    }

    const token =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('hris_access_token')
        : null;

    const response = await fetch(
      `${API_BASE_URL}/payroll/my-payslip/download?${query.toString()}`,
      {
        method: 'GET',
        headers: {
          ...(params.userId ? { 'x-user-id': params.userId } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
    );

    if (!response.ok) {
      throw new Error(
        `Không thể tải xuống file PDF phiếu lương (${response.status}).`,
      );
    }

    const disposition = response.headers.get('Content-Disposition') || '';
    const rawHint = response.headers.get('X-PDF-Password-Hint');
    const passwordHint = rawHint
      ? decodeURIComponent(rawHint)
      : 'Số CCCD hoặc Ngày sinh (DDMMYYYY)';

    let filename =
      params.fallbackFilename ||
      `Payslip_${params.year}_${String(params.month).padStart(2, '0')}.pdf`;

    const match = disposition.match(/filename="?([^"]+)"?/i);
    if (match?.[1]) {
      filename = decodeURIComponent(match[1]);
    }

    const pdfBlob = await response.blob();
    const blob = new Blob([pdfBlob], { type: 'application/pdf' });

    if (typeof window !== 'undefined') {
      const objectUrl = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(objectUrl);
    }

    return { filename, passwordHint };
  }
}
