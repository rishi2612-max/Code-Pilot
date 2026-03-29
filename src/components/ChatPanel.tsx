"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Bot,
  User,
  Loader2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { TutorMode } from "@/app/page";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  isLoading: boolean;
  tutorMode: TutorMode;
  onSendMessage: (message: string) => void;
  onRequestNextStep?: () => void;
  canRequestNextStep?: boolean;
  currentStepTitle: string;
}

export default function ChatPanel({
  messages,
  isLoading,
  tutorMode,
  onSendMessage,
  onRequestNextStep,
  canRequestNextStep = true,
  currentStepTitle,
}: ChatPanelProps) {

  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  };

  return (
    <div className="flex flex-col h-full">
      {/* ====== HEADER ====== */}
      <div className="px-4 py-3 border-b border-[var(--border-primary)] flex items-center gap-2">
        <Bot className="w-4 h-4 text-[var(--accent-blue)]" />
        <span className="text-sm font-bold">
          {tutorMode === "mentor" ? "Mentor Mode" : "Guide Mode"}
        </span>
        <span className="text-xs text-[var(--text-muted)] ml-auto truncate max-w-[140px]">
          {currentStepTitle}
        </span>
      </div>

      {/* ====== MESSAGES ====== */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full text-center gap-3 py-8"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)] flex items-center justify-center">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Ready to guide you!
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-[240px]">
              {tutorMode === "mentor"
                ? "I'll challenge you with questions and hints. Try to solve it yourself first!"
                : "I'll provide line-by-line code with clear explanations. Write it out or copy-paste to proceed."}
            </p>
          </motion.div>
        )}

        <AnimatePresence>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex gap-2.5 ${
                msg.role === "user" ? "flex-row-reverse" : ""
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  msg.role === "user"
                    ? "bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)]"
                    : "bg-[var(--bg-tertiary)] border border-[var(--border-primary)]"
                }`}
              >
                {msg.role === "user" ? (
                  <User className="w-3.5 h-3.5 text-white" />
                ) : (
                  <Bot className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
                )}
              </div>
              <div
                className={`max-w-[85%] px-3.5 py-2.5 ${
                  msg.role === "user" ? "chat-bubble-user" : "chat-bubble-ai"
                }`}
              >
                <div className="chat-markdown text-sm">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-2.5"
          >
            <div className="w-7 h-7 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)] flex items-center justify-center">
              <Bot className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
            </div>
            <div className="chat-bubble-ai px-4 py-3 flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-[var(--accent-blue)] animate-spin" />
              <span className="text-xs text-[var(--text-muted)]">
                Thinking...
              </span>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ====== INPUT ====== */}
      <div className="px-4 pb-4 pt-2 border-t border-[var(--border-primary)] space-y-3">
        {/* Next Part Action Button (Guide Mode) */}
        {tutorMode === "guide" && (
          <motion.button
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={onRequestNextStep}
            disabled={isLoading || !canRequestNextStep}
            className={`w-full py-2.5 rounded-xl flex items-center justify-center gap-2 border transition-all text-xs font-bold uppercase tracking-widest ${
              !canRequestNextStep 
                ? "bg-[var(--bg-tertiary)] border-[var(--border-primary)] text-[var(--text-muted)] cursor-not-allowed opacity-50"
                : "bg-gradient-to-r from-[var(--accent-blue)]/10 to-[var(--accent-purple)]/10 border-[var(--accent-blue)]/30 text-[var(--accent-blue)] hover:border-[var(--accent-blue)]/60 hover:from-[var(--accent-blue)]/20 hover:to-[var(--accent-purple)]/20 shadow-sm"
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 fill-current" />
            )}
            {!canRequestNextStep ? "Roadmap Complete!" : `Show Next Part`}
          </motion.button>
        )}


        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 glass-card-sm px-3 py-2"
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder={
              tutorMode === "mentor"
                ? "Ask for hints or share your approach..."
                : "Ask for clarification..."
            }
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] resize-none outline-none max-h-[120px]"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-2 rounded-lg bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-opacity flex-shrink-0"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </form>
      </div>

    </div>
  );
}
