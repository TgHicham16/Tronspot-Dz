import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Handshake,
  Lock,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Conversation } from '../types/marketplace';
import { formatDzd, formatRelativeArabicTime, maskPhoneNumber } from '../utils/logistics';

interface ChatWorkspaceProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  currentUserId: string;
  userPhone: string;
  onSelectConversation: (id: string) => void;
  onSendMessage: (conv: Conversation, text: string) => Promise<void>;
  onSharePhone: (conv: Conversation) => Promise<void>;
  onConfirmDeal: (conv: Conversation) => Promise<void>;
  onOpenRating: (conv: Conversation) => void;
  subscribeToMessages: (convId: string) => () => void;
}

export function ChatWorkspace({
  conversations,
  activeConversationId,
  currentUserId,
  userPhone,
  onSelectConversation,
  onSendMessage,
  onSharePhone,
  onConfirmDeal,
  onOpenRating,
  subscribeToMessages,
}: ChatWorkspaceProps) {
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);

  const selected =
    conversations.find((c) => c.id === activeConversationId) || conversations[0] || null;

  useEffect(() => {
    if (!selected) return;
    return subscribeToMessages(selected.id);
  }, [selected?.id, subscribeToMessages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !draftText.trim()) return;
    setSending(true);
    try {
      await onSendMessage(selected, draftText);
      setDraftText('');
    } finally {
      setSending(false);
    }
  }

  if (conversations.length === 0) {
    return (
      <section className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
          <MessageSquare className="w-6 h-6" />
        </div>
        <h2 className="font-display text-lg font-bold text-slate-900">
          لا توجد محادثات خاصة بعد
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          تصفّح طلبات البضائع أو رحلات الروتور فارغ واضغط على «تقديم عرض» لفتح محادثة آمنة دون كشف
          رقم هاتفك تلقائياً.
        </p>
      </section>
    );
  }

  const isOwner = selected ? selected.ownerId === currentUserId : false;
  const partnerName = selected ? (isOwner ? selected.bidderName : selected.ownerName) : '';
  const mySharedPhone = selected
    ? isOwner
      ? selected.ownerSharedPhone
      : selected.bidderSharedPhone
    : undefined;
  const partnerSharedPhone = selected
    ? isOwner
      ? selected.bidderSharedPhone
      : selected.ownerSharedPhone
    : undefined;
  const iAlreadyRated = selected ? (isOwner ? selected.ownerRated : selected.bidderRated) : false;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Conversations List */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">
            المحادثات والعروض ({conversations.length})
          </h2>
          <span className="text-xs text-slate-500">محمي ومشفر</span>
        </div>
        <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
          {conversations.map((conv) => {
            const active = selected?.id === conv.id;
            const convIsOwner = conv.ownerId === currentUserId;
            const other = convIsOwner ? conv.bidderName : conv.ownerName;
            const needsRating =
              conv.dealStatus === 'confirmed' &&
              (convIsOwner ? !conv.ownerRated : !conv.bidderRated);
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv.id)}
                className={`w-full text-right p-4 transition-colors hover:bg-slate-50 ${
                  active ? 'bg-[#0B6E4F]/5' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 truncate">{other}</span>
                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    {formatRelativeArabicTime(conv.updatedAt)}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700 truncate mt-1">
                  {conv.listingTitle}
                </p>
                <div className="flex items-center justify-between gap-2 mt-1.5 text-xs">
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">
                    {formatDzd(conv.proposedPriceDzd)}
                  </span>
                  <span
                    className={
                      needsRating
                        ? 'text-amber-700 font-semibold'
                        : conv.dealStatus === 'rated'
                        ? 'text-[#0B6E4F] font-semibold'
                        : conv.dealStatus === 'cancelled'
                        ? 'text-slate-400'
                        : 'text-slate-500'
                    }
                  >
                    {needsRating
                      ? 'بانتظار تقييمك'
                      : conv.dealStatus === 'rated'
                      ? 'مكتملة ومقيّمة'
                      : conv.dealStatus === 'cancelled'
                      ? 'ملغاة'
                      : 'قيد التفاوض'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Conversation Thread */}
      {selected && (
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden min-h-[540px]">
          {/* Thread Header */}
          <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">{partnerName}</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {selected.listingTitle} · العرض المقترح:{' '}
                  <strong className="font-mono tabular-nums">
                    {formatDzd(selected.proposedPriceDzd)}
                  </strong>
                </p>
              </div>

              {/* Deal Action Controls */}
              <div className="flex flex-wrap items-center gap-2">
                {selected.dealStatus === 'negotiating' && (
                  <button
                    type="button"
                    onClick={() => void onConfirmDeal(selected)}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Handshake className="w-4 h-4" />
                    <span>تم الاتفاق على النقل</span>
                  </button>
                )}

                {selected.dealStatus === 'confirmed' && !iAlreadyRated && (
                  <button
                    type="button"
                    onClick={() => onOpenRating(selected)}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Star className="w-4 h-4" />
                    <span>تقييم الطرف الآخر (إجباري)</span>
                  </button>
                )}

                {selected.dealStatus === 'rated' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E4F]">
                    <CheckCircle2 className="w-4 h-4" />
                    تم إغلاق العملية والتقييم بنجاح
                  </span>
                )}
              </div>
            </div>

            {/* Phone Privacy Control Bar */}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                {partnerSharedPhone ? (
                  <>
                    <Phone className="w-4 h-4 text-[#0B6E4F] shrink-0" />
                    <span>
                      هاتف الطرف الآخر:{' '}
                      <a
                        href={`tel:${partnerSharedPhone.replace(/\s+/g, '')}`}
                        className="font-mono font-bold text-[#0B6E4F] underline tabular-nums"
                        dir="ltr"
                      >
                        {partnerSharedPhone}
                      </a>
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>
                      رقم الهاتف مخفي لحمايتك ({maskPhoneNumber(userPhone)}) — لا يُكشف إلا بموافقتك
                    </span>
                  </>
                )}
              </div>

              {!mySharedPhone ? (
                <button
                  type="button"
                  onClick={() => void onSharePhone(selected)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold hover:border-[#0B6E4F] hover:text-[#0B6E4F] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>مشاركة رقمي</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#0B6E4F] font-semibold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>شاركت رقمك في هذه المحادثة فقط</span>
                </span>
              )}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[360px] bg-[#F7F8FA]/60">
            {(selected.messages || []).map((msg) => {
              const mine = msg.senderId === currentUserId;
              if (msg.messageType === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="mx-auto max-w-lg text-center text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3.5 py-2"
                  >
                    {msg.text}
                  </div>
                );
              }
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${mine ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                      mine
                        ? 'bg-[#0B6E4F] text-white'
                        : 'bg-white border border-slate-200 text-slate-900'
                    }`}
                  >
                    {msg.messageType === 'offer' && (
                      <div
                        className={`text-[11px] font-semibold mb-1 ${
                          mine ? 'text-emerald-100' : 'text-[#0B6E4F]'
                        }`}
                      >
                        عرض رسمي داخل التطبيق
                      </div>
                    )}
                    <p>{msg.text}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 px-1">
                    {msg.senderName} · {formatRelativeArabicTime(msg.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Message Input */}
          <form
            onSubmit={handleSend}
            className="p-3.5 border-t border-slate-200 bg-white flex items-center gap-2.5"
          >
            <input
              type="text"
              aria-label="اكتب رسالتك داخل المحادثة"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="اكتب رسالتك للاتفاق على توقيت التحميل والتفاصيل..."
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
            />
            <button
              type="submit"
              disabled={sending || !draftText.trim()}
              aria-label="إرسال الرسالة"
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">إرسال</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
