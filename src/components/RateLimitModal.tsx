"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Clock, Key, X, ArrowRight } from "lucide-react";

interface RateLimitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

export default function RateLimitModal({
  isOpen,
  onClose,
  onOpenSettings,
}: RateLimitModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative glass-card p-6 max-w-md w-full z-10"
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
            >
              <X className="w-4 h-4 text-[var(--text-muted)]" />
            </button>

            {/* Warning icon */}
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 flex items-center justify-center">
                <AlertTriangle className="w-8 h-8 text-amber-400" />
              </div>
            </div>

            <h2 className="text-xl font-bold text-center mb-2">
              API Limit Reached
            </h2>
            <p className="text-sm text-[var(--text-secondary)] text-center mb-6 leading-relaxed">
              The free Gemini API quota has been exhausted. Don&apos;t worry —{" "}
              <span className="text-[var(--accent-green)] font-semibold">
                your progress is automatically saved
              </span>
              . You have two options:
            </p>

            {/* Option 1: Wait */}
            <button
              onClick={onClose}
              className="w-full mb-3 p-4 glass-card-sm flex items-center gap-4 group hover:border-[var(--accent-cyan)]/40 transition-all text-left"
            >
              <div className="w-11 h-11 rounded-xl bg-[var(--accent-cyan)]/10 border border-[var(--accent-cyan)]/20 flex items-center justify-center flex-shrink-0">
                <Clock className="w-5 h-5 text-[var(--accent-cyan)]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Wait & Resume Later
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Quota resets at midnight (Pacific Time). Come back tomorrow
                  and pick up exactly where you left off.
                </p>
              </div>
            </button>

            {/* Option 2: Add own key */}
            <button
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="w-full p-4 glass-card-sm flex items-center gap-4 group hover:border-[var(--accent-purple)]/40 transition-all text-left"
            >
              <div className="w-11 h-11 rounded-xl bg-[var(--accent-purple)]/10 border border-[var(--accent-purple)]/20 flex items-center justify-center flex-shrink-0">
                <Key className="w-5 h-5 text-[var(--accent-purple)]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-1">
                  Add Your Own API Key
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-purple)] group-hover:translate-x-1 transition-transform" />
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Get a free Gemini API key with your own quota. Takes 2
                  minutes. We&apos;ll guide you through it.
                </p>
              </div>
            </button>

            <p className="text-[10px] text-[var(--text-muted)] text-center mt-4">
              🔒 Your API key is stored only in your browser. It never touches
              our servers.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
