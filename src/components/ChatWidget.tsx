import { FormEvent, useState } from 'react';
import { Bot, Send, X } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();
    const message = input.trim();
    if (!message || sending) return;

    setInput('');
    setSending(true);
    setMessages((current) => [...current, { role: 'user', text: message }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'تعذّر إرسال الرسالة.');
      }
      setMessages((current) => [
        ...current,
        { role: 'assistant', text: data.reply },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          text: error instanceof Error ? error.message : 'حدث خطأ غير متوقع.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-40" dir="rtl">
      {open && (
        <section
          role="dialog"
          aria-label="مساعد ChatGPT"
          className="mb-3 flex h-[480px] w-[min(360px,calc(100vw-2rem))] flex-col rounded-xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-blue-700" aria-hidden="true" />
              <strong className="text-sm">مساعد Router Control</strong>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
              aria-label="إغلاق الدردشة"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                اسأل عن الحصص، الأجهزة، الخطوط، أو التقارير.
              </p>
            )}
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm leading-6 ${
                  message.role === 'user'
                    ? 'mr-auto bg-blue-700 text-white'
                    : 'ml-auto bg-slate-100 text-slate-800'
                }`}
              >
                {message.text}
              </div>
            ))}
            {sending && (
              <div className="ml-auto max-w-[85%] rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-500">
                جاري الكتابة…
              </div>
            )}
          </div>

          <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-200 p-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={4000}
              placeholder="اكتب رسالتك..."
              className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-blue-700 text-white disabled:opacity-50"
              aria-label="إرسال"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-blue-700 px-4 text-sm font-semibold text-white shadow-lg hover:bg-blue-800"
        >
          <Bot className="h-5 w-5" aria-hidden="true" />
          ChatGPT
        </button>
      )}
    </div>
  );
}
