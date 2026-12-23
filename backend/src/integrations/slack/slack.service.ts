import { Injectable, Logger } from '@nestjs/common';

export interface SlackLeaveNotificationPayload {
  requestId: string;
  employeeName: string;
  employeeEmail: string;
  approverName?: string;
  requestType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  overtimeHours?: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  approverComment?: string;
  channel?: string;
}

@Injectable()
export class SlackService {
  private readonly logger = new Logger(SlackService.name);
  private readonly webhookUrl = process.env.SLACK_WEBHOOK_URL || '';
  private readonly defaultChannel = process.env.SLACK_DEFAULT_CHANNEL || '#hr-approvals';
  private readonly botName = process.env.SLACK_BOT_NAME || 'MEGA HRIS Bot';

  async sendLeaveOrOtNotification(
    payload: SlackLeaveNotificationPayload,
  ): Promise<boolean> {
    const statusBadge =
      payload.status === 'APPROVED'
        ? ':white_check_mark: *ĐÃ PHÊ DUYỆT*'
        : payload.status === 'REJECTED'
        ? ':x: *ĐÃ TỪ CHỐI*'
        : ':hourglass_flowing_sand: *CHỜ PHÊ DUYỆT*';

    const detailLine =
      payload.requestType === 'OVERTIME'
        ? `*Số giờ OT:* ${payload.overtimeHours || 0} giờ (Ngày ${payload.startDate})`
        : `*Thời gian nghỉ:* ${payload.startDate} → ${payload.endDate} (${payload.totalDays} ngày)`;

    const slackMessage = {
      channel: payload.channel || this.defaultChannel,
      username: this.botName,
      icon_emoji: ':calendar:',
      text: `[HRIS] Cập nhật đơn ${payload.requestType} của ${payload.employeeName}`,
      blocks: [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: `📋 Thông báo Đơn ${payload.requestType}`,
            emoji: true,
          },
        },
        {
          type: 'section',
          fields: [
            {
              type: 'mrkdwn',
              text: `*Nhân viên:*\n${payload.employeeName} (${payload.employeeEmail})`,
            },
            {
              type: 'mrkdwn',
              text: `*Trạng thái:*\n${statusBadge}`,
            },
            {
              type: 'mrkdwn',
              text: detailLine,
            },
            {
              type: 'mrkdwn',
              text: `*Người duyệt:*\n${payload.approverName || 'Line Manager'}`,
            },
          ],
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Lý do:* ${payload.reason}${
              payload.approverComment
                ? `\n*Ghi chú phê duyệt:* ${payload.approverComment}`
                : ''
            }`,
          },
        },
      ],
    };

    if (!this.webhookUrl || this.webhookUrl.includes('T00000000')) {
      this.logger.log(
        `[Slack Dry-Run] Notification prepared for ${payload.employeeEmail} (${payload.status})`,
      );
      return true;
    }

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slackMessage),
      });
      return response.ok;
    } catch (error) {
      this.logger.warn(
        `Slack webhook delivery failed: ${(error as Error).message}`,
      );
      return false;
    }
  }
}
