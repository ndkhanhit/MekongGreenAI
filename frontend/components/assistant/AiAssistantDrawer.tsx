'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  X,
  Download,
  ArrowUpRight,
  Bot,
  CheckCircle2,
} from 'lucide-react';
import { v3Api } from '../../services/v3.service';

interface ChatMsg {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  actionTaken?: string;
  downloadUrl?: string;
  navigateTo?: string;
  suggestions?: string[];
}

const QUICK_CHIPS = [
  'Báo cáo nhanh hôm nay',
  'Chấm công remote hôm nay 8 tiếng làm Smart Rice',
  'Giao việc cho Khánh rà soát hồ sơ Smart Rice trước 29/12',
  'Tạo biên bản họp hôm nay về bàn giao Tây Ninh',
  'Duyệt tất cả đơn đang chờ',
  'Cấp tài khoản AI cho Trần Hoàng Phúc',
];

const API_HOST = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/api\/v1$/, '');

function renderSimpleMarkdown(text: string) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <div key={i} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold text-slate-900">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          ),
        )}
      </div>
    );
  });
}

export const AiAssistantDrawer: React.FC<{ activeUserId: string }> = ({ activeUserId }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text:
        'Xin chào! Tôi là **Trợ lý AI Mekong Green AI**.\n' +
        'Bạn chỉ cần nhắn tự nhiên — tôi sẽ **tự động thực hiện ngay**: chấm công, tạo biên bản họp & xuất Word, giao việc Kanban, duyệt đơn, quản lý thực tập sinh hay cấp tài khoản AI.',
      suggestions: QUICK_CHIPS.slice(0, 4),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await v3Api.chatAssistant(trimmed, activeUserId);
      const aiMsg: ChatMsg = {
        id: `a-${Date.now()}`,
        sender: 'ai',
        text: res.reply,
        actionTaken: res.actionTaken,
        downloadUrl: res.downloadUrl ? `${API_HOST}${res.downloadUrl}` : undefined,
        navigateTo: res.navigateTo,
        suggestions: res.suggestions,
      };
      setMessages((prev) => [...prev, aiMsg]);

      // Auto-refresh active page data whenever AI modifies workspace
      if (res.actionTaken && res.actionTaken !== 'DASHBOARD_SUMMARY') {
        window.dispatchEvent(new CustomEvent('mgai:data-updated'));
      }
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: 'ai',
          text: `⚠️ Có lỗi kết nối tới Trợ lý AI: ${e.message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="print:hidden fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#13294B] to-emerald-600 hover:from-[#1B365D] hover:to-emerald-500 text-white shadow-xl shadow-emerald-900/25 border border-white/15 transition active:scale-95"
      >
        <Sparkles className="w-4 h-4 text-emerald-300" />
        <span className="text-xs font-bold tracking-wide">Trợ lý AI</span>
      </button>

      {/* Slide-over Drawer (Full-height mobile & desktop) */}
      {open && (
        <div className="print:hidden fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-slate-200">
            {/* Drawer Header */}
            <div className="px-4 py-3.5 bg-[#13294B] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-emerald-300" />
                </div>
                <div>
                  <div className="text-sm font-bold leading-tight">Trợ lý AI Mekong Green AI</div>
                  <div className="text-[11px] text-emerald-300">
                    Chat để thực hiện tự động mọi nghiệp vụ
                  </div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm ${
                      m.sender === 'user'
                        ? 'bg-[#13294B] text-white rounded-br-sm'
                        : 'bg-white text-slate-700 border border-slate-200 rounded-bl-sm'
                    }`}
                  >
                    {m.actionTaken && m.actionTaken !== 'DASHBOARD_SUMMARY' && (
                      <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full mb-1.5">
                        <CheckCircle2 className="w-3 h-3" /> Đã thực thi tự động
                      </div>
                    )}
                    <div>{renderSimpleMarkdown(m.text)}</div>

                    {/* Action buttons inside AI bubble */}
                    {(m.downloadUrl || m.navigateTo) && (
                      <div className="flex flex-wrap gap-2 mt-2.5 pt-2 border-t border-slate-100">
                        {m.downloadUrl && (
                          <a
                            href={m.downloadUrl}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                          >
                            <Download className="w-3.5 h-3.5" /> Tải Word (.DOCX)
                          </a>
                        )}
                        {m.navigateTo && (
                          <a
                            href={m.navigateTo}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#13294B] text-[11px] font-semibold"
                          >
                            Mở trang kết quả <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick Suggestions */}
                  {m.suggestions && m.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2 max-w-[95%]">
                      {m.suggestions.map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => sendText(sug)}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 transition text-left"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="text-xs text-slate-500 italic px-2">
                  Trợ lý AI đang xử lý và thực hiện thao tác...
                </div>
              )}
            </div>

            {/* Quick Bar + Input */}
            <div className="p-3 bg-white border-t border-slate-200 space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => sendText(chip)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 whitespace-nowrap shrink-0 transition"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendText(input);
                }}
                className="flex items-center gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Nhập lệnh... (VD: Chấm công remote hôm nay)"
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
