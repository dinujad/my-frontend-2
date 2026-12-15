"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { chatApi } from "@/lib/chat-api";
import { usePathname } from "next/navigation";

type ChatStatus = "waiting" | "assigned" | "active" | "transferred" | "closed";

type Message = {
  id: number;
  sender_type: "customer" | "agent" | "system";
  message: string;
  created_at: string;
};

type Conversation = {
  id: number;
  session_id: string;
  status: ChatStatus;
  messages: Message[];
  assigned_agent_id?: number | null;
  assigned_agent?: { name: string } | null;
};

type AssistantSuggestion = {
  name: string;
  slug: string;
  reason?: string;
};

type AssistantMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
  suggestions?: AssistantSuggestion[];
  followups?: string[];
  created_at: string;
};

const QUICK_QUESTIONS = [
  { icon: "🛒", text: "Order krnne kohomda?" },
  { icon: "💬", text: "Quotation ganne kohomda?" },
  { icon: "📦", text: "Mage order eke status kohomda?" },
  { icon: "🔑", text: "Account hadaganne kohomda?" },
  { icon: "🚚", text: "Delivery kohomda island-wide?" },
  { icon: "🖨️", text: "Acrylic printing options and prices?" },
];

const FOLLOWUP_POOL = [
  "Payment kohomda karanne?",
  "How to place an order?",
  "Quotation submit karanne kohomda?",
  "Delivery charges kohomda?",
  "WhatsApp number eka monada?",
  "Bulk discount thiyanawada?",
  "Design file send karanne kohomda?",
  "Order track karanne kohomda?",
  "Login wenne kohomda?",
  "Anik similar products thiyanawada?",
];

// Tiny beep using Web Audio API — no external files needed
function playNotificationSound() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.25);
  } catch { /* ignore if audio blocked */ }
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  return formatTime(iso);
}

export function LiveChatWidget() {
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"home" | "form" | "chat" | "assistant">("home");
  const [sessionId, setSessionId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [issue, setIssue] = useState("");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastReadId, setLastReadId] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [agentsOnline, setAgentsOnline] = useState<boolean | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevMessageCount = useRef(0);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize session ID from localStorage
  useEffect(() => {
    let sid = localStorage.getItem("pw_chat_session");
    if (!sid) {
      sid = `sid_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem("pw_chat_session", sid);
    }
    setSessionId(sid);
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages?.length]);

  const refreshAgentStatus = useCallback(() => {
    chatApi.getAgentStatus()
      .then((res) => setAgentsOnline(res.agents_online))
      .catch(() => setAgentsOnline(true));
  }, []);

  // Check if any human agent is online when widget opens
  useEffect(() => {
    if (!open) return;
    refreshAgentStatus();
    const interval = setInterval(refreshAgentStatus, 45000);
    return () => clearInterval(interval);
  }, [open, refreshAgentStatus]);

  // When opening widget, check for existing session
  useEffect(() => {
    if (!open || view !== "home" || !sessionId) return;
    chatApi.getHistory(sessionId).then((res) => {
      if (res.conversation?.messages?.length > 0) {
        setConversation(res.conversation);
        setView("chat");
        // Count unread (agent messages newer than last read)
        const agentMsgs = res.conversation.messages.filter(
          (m: Message) => m.sender_type === "agent" && m.id > lastReadId
        );
        setUnreadCount(agentMsgs.length);
      }
    }).catch(() => {});
  }, [open, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Smart polling — slower when closed, faster when chatting
  const fetchHistory = useCallback(async () => {
    if (!sessionId || view !== "chat") return;
    try {
      const res = await chatApi.getHistory(sessionId);
      if (!res.conversation) return;

      const msgs: Message[] = res.conversation.messages ?? [];
      const newCount = msgs.length;

      // Play sound + count unread if new agent messages arrived
      if (newCount > prevMessageCount.current) {
        const newMsgs = msgs.slice(prevMessageCount.current);
        const hasNewAgentMsg = newMsgs.some((m) => m.sender_type === "agent");
        if (hasNewAgentMsg) {
          playNotificationSound();
          if (!open) {
            const newAgentCount = newMsgs.filter((m) => m.sender_type === "agent").length;
            setUnreadCount((u) => u + newAgentCount);
          }
        }
      }
      prevMessageCount.current = newCount;

      // Auto-read when chat is open
      if (open && view === "chat" && msgs.length > 0) {
        const lastId = msgs[msgs.length - 1]?.id ?? 0;
        if (lastId > lastReadId) {
          setLastReadId(lastId);
          setUnreadCount(0);
          chatApi.markRead(sessionId).catch(() => {});
        }
      }

      setConversation(res.conversation);
      setError(null);
      setRetryCount(0);
    } catch {
      setRetryCount((r) => r + 1);
      if (retryCount >= 5) setError("Connection lost. Retrying…");
    }
  }, [sessionId, view, open, lastReadId, retryCount]);

  useEffect(() => {
    if (!sessionId) return;
    if (view !== "chat") return;

    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

    fetchHistory(); // immediate fetch on view change
    const interval = open ? 3000 : 8000;
    pollIntervalRef.current = setInterval(fetchHistory, interval);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [sessionId, view, open, fetchHistory]);

  // Focus input when switching to chat view
  useEffect(() => {
    if (view === "chat" && open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [view, open]);

  const handleOpen = () => {
    setOpen(true);
    setUnreadCount(0);
  };

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await chatApi.initChat({ session_id: sessionId, name, email });
      setConversation(res.conversation);
      if (issue.trim()) {
        await chatApi.sendMessage(sessionId, issue);
        const updated = await chatApi.getHistory(sessionId);
        if (updated.conversation) setConversation(updated.conversation);
      }
      prevMessageCount.current = res.conversation?.messages?.length ?? 0;
      setView("chat");
    } catch {
      setError("Failed to start chat. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !sessionId || sending) return;

    const textToSend = inputText;
    setInputText("");
    setSending(true);

    // Optimistic UI
    if (conversation) {
      const tempMsg: Message = {
        id: Date.now(),
        sender_type: "customer",
        message: textToSend,
        created_at: new Date().toISOString(),
      };
      setConversation((prev) =>
        prev ? { ...prev, messages: [...prev.messages, tempMsg] } : prev
      );
    }

    try {
      await chatApi.sendMessage(sessionId, textToSend);
      const updated = await chatApi.getHistory(sessionId);
      if (updated.conversation) {
        setConversation(updated.conversation);
        prevMessageCount.current = updated.conversation.messages?.length ?? 0;
      }
    } catch {
      setError("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = () => {
    const newSid = `sid_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem("pw_chat_session", newSid);
    setSessionId(newSid);
    setConversation(null);
    setName("");
    setEmail("");
    setIssue("");
    prevMessageCount.current = 0;
    setView("form");
  };

  const openAssistant = () => {
    setError(null);
    if (assistantMessages.length === 0) {
      setAssistantMessages([
        {
          id: Date.now(),
          role: "assistant",
          text: "Tell me what you need (budget, use case, quantity, material), and I will suggest the best products from our catalog.",
          created_at: new Date().toISOString(),
        },
      ]);
    }
    setView("assistant");
  };

  const handleAssistantSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = assistantInput.trim();
    if (!msg || assistantLoading) return;

    const userMsg: AssistantMessage = {
      id: Date.now(),
      role: "user",
      text: msg,
      created_at: new Date().toISOString(),
    };
    setAssistantMessages((prev) => [...prev, userMsg]);
    setAssistantInput("");
    setAssistantLoading(true);

    try {
      // Build history from current messages for RAG context (last 6 turns)
      const history = assistantMessages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-6)
        .map((m) => ({ role: m.role as "user" | "assistant", content: m.text }));

      const res = await chatApi.askAssistant(msg, history);
      // Pick 3 random follow-up questions, different each time
      const shuffled = [...FOLLOWUP_POOL].sort(() => Math.random() - 0.5);
      const followups = shuffled.slice(0, 3);
      const aiMsg: AssistantMessage = {
        id: Date.now() + 1,
        role: "assistant",
        text: String(res.reply ?? "").trim() || "I can help. Tell me a bit more about what you are looking for.",
        suggestions: Array.isArray(res.suggestions) ? res.suggestions : [],
        followups,
        created_at: new Date().toISOString(),
      };
      setAssistantMessages((prev) => [...prev, aiMsg]);
    } catch {
      setAssistantMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: "Sorry, AI shopping help is unavailable right now. Please try again in a moment.",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setAssistantLoading(false);
    }
  };

  const sendAssistantQuick = (text: string) => {
    if (assistantLoading) return;
    const userMsg: AssistantMessage = {
      id: Date.now(),
      role: "user",
      text,
      created_at: new Date().toISOString(),
    };
    // Build history from current messages BEFORE adding userMsg
    const history = [...assistantMessages, userMsg]
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-6)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.text }));

    setAssistantMessages((prev) => [...prev, userMsg]);
    setAssistantInput("");
    setAssistantLoading(true);

    chatApi.askAssistant(text, history).then((res) => {
      const shuffled = [...FOLLOWUP_POOL].sort(() => Math.random() - 0.5);
      setAssistantMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: String(res.reply ?? "").trim() || "I can help. Tell me a bit more about what you are looking for.",
          suggestions: Array.isArray(res.suggestions) ? res.suggestions : [],
          followups: shuffled.slice(0, 3),
          created_at: new Date().toISOString(),
        },
      ]);
    }).catch(() => {
      setAssistantMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: "Sorry, AI shopping help is unavailable right now. Please try again in a moment.",
          created_at: new Date().toISOString(),
          },
        ]);
    }).finally(() => setAssistantLoading(false));
  };

  // Don't render on admin pages
  if (pathname?.startsWith("/admin")) return null;

  const noAgentsOnline = agentsOnline === false;

  const renderOfflineAgentNotice = (compact = false) => {
    if (!noAgentsOnline) return null;
    return (
      <div className={compact ? "mb-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-3" : "rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-orange-50/60 px-4 py-3.5"}>
        <div className="flex items-start gap-3">
          <span className="relative mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            <span className="absolute inset-0 animate-ping rounded-full border border-amber-400/50" />
          </span>
          <div className="min-w-0">
            <p className={`font-bold text-amber-950 ${compact ? "text-xs" : "text-sm"}`}>
              Human support is currently offline
            </p>
            <p className={`mt-0.5 leading-relaxed text-amber-800/90 ${compact ? "text-[11px]" : "text-xs"}`}>
              Printo AI is online and ready to help instantly.
            </p>
          </div>
        </div>
        {compact ? (
          <button
            type="button"
            onClick={openAssistant}
            className="mt-3 w-full rounded-xl bg-gray-950 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
          >
            Continue with Printo AI
          </button>
        ) : null}
      </div>
    );
  };

  // ─── Home View ───────────────────────────────────────────────────────────────
  const renderHome = () => (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-gradient-to-b from-white via-white to-slate-50/80 px-4 py-5 sm:px-5 sm:py-6">
      <div className="relative overflow-hidden rounded-[22px] bg-gray-950 px-5 py-5 text-white shadow-xl shadow-gray-950/10 sm:px-6 sm:py-6">
        <div className="pointer-events-none absolute -right-12 -top-14 h-36 w-36 rounded-full bg-brand-red/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-4 h-32 w-32 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-red text-white shadow-lg shadow-brand-red/30 sm:h-14 sm:w-14">
          <svg className="h-6 w-6 sm:h-7 sm:w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/45">Welcome to PrintWorks</p>
            <h3 className="mt-1 text-xl font-black tracking-tight sm:text-2xl">Hi there! <span aria-hidden>👋</span></h3>
            <p className="mt-1 text-xs text-white/60 sm:text-sm">How can we help you today?</p>
          </div>
        </div>
      </div>

      <div className="mt-4">{renderOfflineAgentNotice()}</div>

      <div className="mt-4 space-y-2.5">
        <button
          onClick={openAssistant}
          className="group relative flex w-full items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-4 py-3.5 font-bold text-white shadow-lg shadow-indigo-500/20 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/25 active:translate-y-0"
        >
          <span className="pointer-events-none absolute -right-6 -top-10 h-24 w-24 rounded-full bg-white/15 blur-2xl" />
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 3v2.25M14.25 3v2.25M8.25 8.25h7.5M5.25 6.75h13.5A1.5 1.5 0 0120.25 8.25v10.5a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5V8.25a1.5 1.5 0 011.5-1.5zM9 12h.008v.008H9V12zm3 0h.008v.008H12V12zm3 0h.008v.008H15V12z" />
            </svg>
            </span>
            <span className="text-left">
              <span className="block text-sm">Chat with Printo AI</span>
              <span className="mt-0.5 block text-[10px] font-medium text-white/65">Instant product &amp; order help</span>
            </span>
          </div>
          <svg className="relative h-4 w-4 opacity-80 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        {!noAgentsOnline ? (
        <button
          onClick={() => setView("form")}
          className="group flex w-full items-center justify-between rounded-2xl bg-brand-red px-4 py-3.5 font-bold text-white shadow-lg shadow-brand-red/15 transition hover:-translate-y-0.5 hover:bg-red-700"
        >
          <div className="flex items-center gap-3">
            <svg className="w-5 h-5 text-red-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
            </svg>
            Start Live Chat
          </div>
          <svg className="w-4 h-4 opacity-70 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        ) : null}
        <a href="/dashboard/orders"
          className="flex w-full items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
          onClick={() => setOpen(false)}
        >
          <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          Track My Order
        </a>
        <a href="/contact"
          className="flex w-full items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
          onClick={() => setOpen(false)}
        >
          <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Read FAQs
        </a>
      </div>
    </div>
  );

  // ─── Form View ───────────────────────────────────────────────────────────────
  const renderForm = () => (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-white p-4 sm:p-6">
      <div className="mb-6 flex items-center gap-3">
        <button onClick={() => setView("home")} className="text-gray-400 hover:text-gray-800 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h3 className="font-bold text-gray-900">Start a conversation</h3>
      </div>

      {renderOfflineAgentNotice(true)}

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleStartChat} className="space-y-4 flex-1">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Your Name <span className="text-brand-red">*</span></label>
          <input
            required type="text" value={name} onChange={(e) => setName(e.target.value)}
            className="w-full border-b border-gray-200 pb-2 pt-1 text-sm focus:outline-none focus:border-brand-red transition-colors"
            placeholder="Nimal Perera"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Email <span className="text-brand-red">*</span></label>
          <input
            required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full border-b border-gray-200 pb-2 pt-1 text-sm focus:outline-none focus:border-brand-red transition-colors"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">How can we help? <span className="text-gray-400">(optional)</span></label>
          <textarea
            value={issue} onChange={(e) => setIssue(e.target.value)}
            className="w-full border-b border-gray-200 pb-2 pt-1 text-sm focus:outline-none focus:border-brand-red transition-colors resize-none"
            rows={2} placeholder="Describe your issue…"
          />
        </div>
        <button
          disabled={loading} type="submit"
          className="w-full bg-brand-red text-white py-3 mt-4 rounded-xl font-bold hover:bg-red-700 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <><span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Connecting…</>
          ) : "Connect with Agent"}
        </button>
      </form>
    </div>
  );

  // ─── Chat View ───────────────────────────────────────────────────────────────
  const renderChat = () => {
    const isClosed = conversation?.status === "closed";
    const isWaiting = conversation?.status === "waiting";
    const agentName = conversation?.assigned_agent?.name ?? "Agent";

    // Show typing indicator when: waiting or last message was from customer and status is active
    const messages = conversation?.messages ?? [];
    const lastMsg = messages[messages.length - 1];
    const showTyping = isWaiting ||
      (conversation?.status === "active" && lastMsg?.sender_type === "customer");

    return (
      <div className="flex-1 flex flex-col bg-gray-50 h-full overflow-hidden">
        {/* Chat header */}
        <div className="bg-white border-b border-gray-100 p-3 shadow-sm flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isClosed ? "bg-gray-400" :
              isWaiting ? "bg-yellow-400 animate-pulse" :
              "bg-green-500"
            }`} />
            <div>
              <h3 className="text-sm font-bold text-gray-800">Print Works Support</h3>
              <p className="text-[11px] text-gray-500">
                {isClosed ? "Chat ended" :
                 isWaiting ? (noAgentsOnline ? "No agents online right now" : "Finding an available agent…") :
                 `Chatting with ${agentName}`}
              </p>
            </div>
          </div>
          {!isClosed && (
            <button
              onClick={handleNewChat}
              className="text-[11px] font-semibold text-gray-400 hover:text-brand-red transition-colors px-2 py-1 rounded"
              title="Start new chat"
            >
              New chat
            </button>
          )}
        </div>

        {/* Error bar */}
        {error && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-700 font-medium flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            {error}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isWaiting && noAgentsOnline ? renderOfflineAgentNotice(true) : null}

          {/* Date separator */}
          <div className="text-center my-2">
            <span className="bg-gray-200 text-gray-500 text-[10px] font-bold px-3 py-1 uppercase tracking-widest rounded-full">Today</span>
          </div>

          {messages.map((msg) => {
            if (msg.sender_type === "system") {
              return (
                <div key={msg.id} className="flex justify-center my-2">
                  <span className="text-[11px] font-medium text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{msg.message}</span>
                </div>
              );
            }

            const isCustomer = msg.sender_type === "customer";
            return (
              <div key={msg.id} className={`flex ${isCustomer ? "justify-end" : "justify-start"} group`}>
                {!isCustomer && (
                  <div className="w-6 h-6 rounded-full bg-brand-red text-white flex shrink-0 items-center justify-center text-[10px] font-bold mr-2 mt-auto">
                    PW
                  </div>
                )}
                <div className="flex flex-col gap-0.5 max-w-[80%]">
                  <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    isCustomer
                      ? "bg-brand-red text-white rounded-br-sm"
                      : "bg-white border border-gray-100 shadow-sm text-gray-800 rounded-bl-sm"
                  }`}>
                    {msg.message}
                  </div>
                  <span className={`text-[10px] text-gray-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity ${isCustomer ? "text-right" : "text-left"}`}>
                    {formatTime(msg.created_at)}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Typing indicator */}
          {showTyping && !isClosed && (
            <div className="flex justify-start">
              <div className="w-6 h-6 rounded-full bg-brand-red text-white flex shrink-0 items-center justify-center text-[10px] font-bold mr-2">PW</div>
              <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="bg-white border-t border-gray-100 p-3 shrink-0">
          {isClosed ? (
            <div className="text-center py-2">
              <p className="text-sm text-gray-500 font-medium">Chat ended.</p>
              <button onClick={handleNewChat} className="mt-2 text-xs font-bold text-brand-red hover:underline">
                Start new chat
              </button>
            </div>
          ) : (
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isWaiting ? "Agent is joining…" : "Type a message…"}
                disabled={isWaiting}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red transition-all disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || sending || isWaiting}
                className="w-9 h-9 flex items-center justify-center bg-brand-red text-white rounded-full disabled:opacity-50 transition-all hover:bg-red-700 active:scale-95"
              >
                {sending ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4 translate-x-[1px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  };

  const renderAssistant = () => {
    const onlyWelcome = assistantMessages.length === 1 && assistantMessages[0].role === "assistant";
    return (
      <div className="flex-1 flex flex-col bg-gray-50 h-full overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-gray-100 p-3 shadow-sm flex items-center gap-2.5 shrink-0">
          <button onClick={() => setView("home")} className="text-gray-400 hover:text-gray-800 transition-colors p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h3 className="text-sm font-bold text-gray-800">AI Shopping Assistant</h3>
            <p className="text-[11px] text-gray-500">Ask anything about our products &amp; services</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {assistantMessages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  isUser
                    ? "bg-brand-red text-white rounded-br-sm"
                    : "bg-white border border-gray-100 text-gray-800 rounded-bl-sm shadow-sm"
                }`}>
                  <p className="leading-relaxed">{msg.text}</p>

                  {/* Product suggestions */}
                  {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-gray-100 pt-2.5">
                      <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Suggested products</p>
                      {msg.suggestions.map((s, idx) => (
                        <a
                          key={`${s.slug}-${idx}`}
                          href={`/product/${s.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 hover:border-brand-red/40 hover:bg-red-50 transition-colors"
                        >
                          <span className="mt-0.5 shrink-0 text-brand-red">→</span>
                          <div>
                            <p className="text-xs font-bold text-gray-800">{s.name}</p>
                            {s.reason ? <p className="mt-0.5 text-[11px] text-gray-500">{s.reason}</p> : null}
                          </div>
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Follow-up question chips */}
                  {!isUser && msg.followups && msg.followups.length > 0 && !assistantLoading && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-gray-100 pt-2.5">
                      {msg.followups.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendAssistantQuick(q)}
                          className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-100 hover:border-indigo-300"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing indicator */}
          {assistantLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
              </div>
            </div>
          )}

          {/* Initial quick questions — shown only before first user message */}
          {onlyWelcome && !assistantLoading && (
            <div className="space-y-1.5 pt-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 px-1">Quick questions</p>
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q.text}
                  type="button"
                  onClick={() => sendAssistantQuick(q.text)}
                  className="w-full flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-left text-xs font-medium text-gray-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800"
                >
                  <span className="text-base leading-none">{q.icon}</span>
                  {q.text}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Input bar */}
        <div className="bg-white border-t border-gray-100 pt-3 px-3 pb-1 shrink-0">
          <form onSubmit={handleAssistantSend} className="flex items-center gap-2">
            <input
              type="text"
              value={assistantInput}
              onChange={(e) => setAssistantInput(e.target.value)}
              placeholder="Ask anything about our store…"
              className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            <button
              type="submit"
              disabled={!assistantInput.trim() || assistantLoading}
              className="w-9 h-9 flex items-center justify-center bg-indigo-600 text-white rounded-full disabled:opacity-50 transition-all hover:bg-indigo-700 active:scale-95"
            >
              <svg className="w-4 h-4 translate-x-[1px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </form>
          <p className="mt-1.5 pb-1 text-center text-[10px] text-gray-300">
            Developed by{" "}
            <span className="font-semibold text-gray-400">E media solution</span>
          </p>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-x-3 bottom-[calc(0.75rem+var(--mobile-buy-bar-h,0px))] z-[100] flex flex-col items-end gap-3 sm:inset-x-auto sm:bottom-[calc(1.5rem+var(--mobile-buy-bar-h,0px))] sm:right-6"
      suppressHydrationWarning
    >
      {/* Widget Window */}
      {open && (
        <div className="flex h-[min(680px,calc(100dvh-1.5rem-var(--mobile-buy-bar-h,0px)))] w-full flex-col overflow-hidden rounded-[28px] border border-gray-200/80 bg-white shadow-[0_28px_90px_-20px_rgba(15,23,42,0.38)] ring-1 ring-black/[0.03] animate-in fade-in slide-in-from-bottom-4 duration-300 sm:h-[640px] sm:max-h-[84vh] sm:w-[400px] sm:rounded-[26px]">
          {/* Header */}
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#111827] via-[#171923] to-[#25131b] px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="pointer-events-none absolute -right-8 -top-12 h-28 w-28 rounded-full bg-brand-red/25 blur-3xl" />
            <div className="relative flex items-center justify-between text-white">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-red text-xs font-black shadow-lg shadow-brand-red/20">
                  PW
                  <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#171923] ${noAgentsOnline ? "bg-amber-400" : "bg-emerald-400"}`} />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-bold leading-tight sm:text-base">PrintWorks Support</h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/55 sm:text-[11px]">
                    <span>{noAgentsOnline ? "Printo AI available now" : "Human team & Printo AI online"}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:rotate-90 hover:bg-white/20"
                aria-label="Close support"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Body */}
          {view === "home" && renderHome()}
          {view === "form" && renderForm()}
          {view === "chat" && renderChat()}
          {view === "assistant" && renderAssistant()}
        </div>
      )}

      {/* FAB Toggle */}
      <button
        onClick={() => (open ? setOpen(false) : handleOpen())}
        className={`${open ? "hidden sm:flex" : "flex"} relative h-14 w-14 items-center justify-center rounded-full bg-brand-red text-white shadow-xl shadow-brand-red/30 transition-all hover:scale-105 hover:bg-red-700 active:scale-95 sm:h-14 sm:w-14`}
        aria-label="Live Chat"
      >
        {/* Unread badge */}
        {!open && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 rounded-full bg-yellow-400 text-gray-900 flex items-center justify-center text-[10px] font-black px-1 shadow">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
        {open ? (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        )}
      </button>
    </div>
  );
}
