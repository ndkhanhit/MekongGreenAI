import { Injectable, NotFoundException } from '@nestjs/common';
import {
  MeetingMinuteRecord,
  V3StoreService,
  WorkspaceTask,
} from '../../common/database/v3-store.service';
import { generateMeetingDocxBuffer } from './meeting-docx.util';

@Injectable()
export class MeetingsService {
  constructor(private readonly store: V3StoreService) {}

  findAll(): MeetingMinuteRecord[] {
    return [...this.store.getState().meetings].sort((a, b) =>
      b.meetingDate.localeCompare(a.meetingDate),
    );
  }

  findOne(id: string): MeetingMinuteRecord {
    const found = this.store.getState().meetings.find((m) => m.id === id);
    if (!found) {
      throw new NotFoundException(`Không tìm thấy biên bản họp ${id}`);
    }
    return found;
  }

  create(payload: Partial<MeetingMinuteRecord>): MeetingMinuteRecord {
    const state = this.store.getState();
    const now = new Date();
    const year = now.getFullYear();
    const nextNum = String(state.meetings.length + 1).padStart(2, '0');

    const record: MeetingMinuteRecord = {
      id: this.store.newId(),
      code: payload.code?.trim() || `${nextNum}/${year}/BB-MGAI`,
      title: payload.title?.trim() || 'V/v họp giao ban định kỳ Công ty Mekong Green AI',
      meetingDate: payload.meetingDate || now.toISOString().slice(0, 10),
      startTime: payload.startTime || '08:30',
      endTime: payload.endTime || '10:30',
      location:
        payload.location?.trim() ||
        'Văn phòng Công ty TNHH Công nghệ Mekong Green AI (183 Hà Huy Tập, Long Xuyên, An Giang).',
      chairperson: payload.chairperson?.trim() || 'Đoàn Quân Bảo, Chủ tịch hội đồng quản trị',
      directorRep: payload.directorRep?.trim() || 'Bích (Giám đốc điều hành)',
      scientificAdvisor: payload.scientificAdvisor?.trim() || 'Đoàn Thanh Nghị',
      secretary: payload.secretary?.trim() || 'Nguyễn Duy Khánh',
      attendees: Array.isArray(payload.attendees) ? payload.attendees : [],
      absentees: Array.isArray(payload.absentees) ? payload.absentees : [],
      sections: Array.isArray(payload.sections) ? payload.sections : [],
      actionItems: Array.isArray(payload.actionItems)
        ? payload.actionItems.map((a, idx) => ({ ...a, stt: idx + 1 }))
        : [],
      status: payload.status || 'DRAFT',
      tasksSynced: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    state.meetings.unshift(record);
    this.store.persist();
    return record;
  }

  update(id: string, payload: Partial<MeetingMinuteRecord>): MeetingMinuteRecord {
    const meeting = this.findOne(id);
    Object.assign(meeting, {
      ...payload,
      id: meeting.id,
      actionItems: Array.isArray(payload.actionItems)
        ? payload.actionItems.map((a, idx) => ({ ...a, stt: idx + 1 }))
        : meeting.actionItems,
      updatedAt: new Date().toISOString(),
    });
    this.store.persist();
    return meeting;
  }

  remove(id: string): { deleted: boolean; id: string } {
    const state = this.store.getState();
    const idx = state.meetings.findIndex((m) => m.id === id);
    if (idx === -1) {
      throw new NotFoundException(`Không tìm thấy biên bản họp ${id}`);
    }
    state.meetings.splice(idx, 1);
    this.store.persist();
    return { deleted: true, id };
  }

  syncActionItemsToTasks(id: string): {
    meeting: MeetingMinuteRecord;
    createdCount: number;
    tasks: WorkspaceTask[];
  } {
    const meeting = this.findOne(id);
    const state = this.store.getState();
    const created: WorkspaceTask[] = [];
    const now = new Date().toISOString();

    for (const item of meeting.actionItems) {
      if (item.syncedTaskId && state.tasks.some((t) => t.id === item.syncedTaskId)) {
        continue;
      }
      const proj = item.projectId
        ? state.projects.find((p) => p.id === item.projectId)
        : undefined;
      const newTask: WorkspaceTask = {
        id: this.store.newId(),
        title: item.taskTitle,
        description: item.expectedResult,
        projectId: proj?.id,
        projectName: proj?.name,
        assigneeName: item.assignees || 'Chưa phân công',
        deadline: item.deadline || undefined,
        priority: 'HIGH',
        status: 'TODO',
        sourceType: 'MEETING',
        sourceMeetingId: meeting.id,
        sourceMeetingCode: meeting.code,
        createdAt: now,
        updatedAt: now,
      };
      item.syncedTaskId = newTask.id;
      state.tasks.unshift(newTask);
      created.push(newTask);
    }

    meeting.status = 'FINALIZED';
    meeting.tasksSynced = true;
    meeting.updatedAt = now;
    this.store.persist();

    return { meeting, createdCount: created.length, tasks: created };
  }

  async exportDocx(id: string): Promise<{ buffer: Buffer; filename: string }> {
    const meeting = this.findOne(id);
    const buffer = await generateMeetingDocxBuffer(meeting);
    const safeCode = (meeting.code || 'BB-MGAI').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `Bien_ban_hop_${safeCode}_${meeting.meetingDate}.docx`;
    return { buffer, filename };
  }
}
