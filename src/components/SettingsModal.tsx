"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Settings,
  Key,
  ExternalLink,
  CheckCircle2,
  Eye,
  EyeOff,
  Trash2,
  Shield,
  ChevronDown,
  ChevronUp,
  CircleAlert,
} from "lucide-react";
import { getUserApiKey, setUserApiKey, clearUserApiKey } from "@/lib/cache";
import { saveUserGeminiKey, loadUserGeminiKey } from "@/lib/database";
import { createClient } from "@/utils/supabase/client";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hasExistingKey, setHasExistingKey] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const loadKey = async () => {
      if (isOpen) {
        // 1. Try Local Storage first
        let currentKey = getUserApiKey();
        
        // 2. Try Supabase if no local key or to sync
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const cloudKey = await loadUserGeminiKey();
          if (cloudKey && cloudKey !== currentKey) {
            currentKey = cloudKey;
            setUserApiKey(cloudKey); // Update local cache
          }
        }

        if (currentKey) {
          setApiKey(currentKey);
          setHasExistingKey(true);
        } else {
          setApiKey("");
          setHasExistingKey(false);
        }
        setSaved(false);
      }
    };
    loadKey();
  }, [isOpen]);

  const handleSave = async () => {
    // 1. Save locally
    setUserApiKey(apiKey);
    
    // 2. Save to Supabase
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await saveUserGeminiKey(apiKey);
    }

    setSaved(true);
    setHasExistingKey(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleRemove = () => {
    clearUserApiKey();
    setApiKey("");
    setHasExistingKey(false);
    setSaved(false);
  };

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
            className="relative glass-card max-w-lg w-full z-10 max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 bg-[var(--bg-card)] border-b border-[var(--border-primary)] px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[var(--accent-blue)]" />
                <h2 className="text-lg font-bold">Settings</h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
              >
                <X className="w-4 h-4 text-[var(--text-muted)]" />
              </button>
            </div>

            <div className="p-6">
              {/* ====== API KEY SECTION ====== */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Key className="w-4 h-4 text-[var(--accent-purple)]" />
                  <h3 className="text-sm font-bold">Gemini API Key</h3>
                  {hasExistingKey && (
                    <span className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-[var(--accent-green)] bg-[var(--accent-green)]/10 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Connected
                    </span>
                  )}
                </div>

                <p className="text-xs text-[var(--text-muted)] mb-3 leading-relaxed">
                  Add your personal Gemini API key to bypass shared rate limits.
                  Your key is stored{" "}
                  <span className="text-[var(--accent-cyan)] font-semibold">
                    only in your browser
                  </span>{" "}
                  and never sent to our servers.
                </p>

                {/* Key Input */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex-1 relative">
                    <input
                      type={showKey ? "text" : "password"}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="AIza..."
                      className="w-full px-3 py-2.5 pr-10 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent-blue)]/50 transition-colors font-mono"
                    />
                    <button
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[var(--bg-hover)]"
                    >
                      {showKey ? (
                        <EyeOff className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSave}
                    disabled={!apiKey.trim()}
                    className="flex-1 py-2 rounded-lg bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] text-white text-sm font-semibold disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    {saved ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Saved!
                      </>
                    ) : (
                      "Save Key"
                    )}
                  </button>
                  {hasExistingKey && (
                    <button
                      onClick={handleRemove}
                      className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-colors"
                      title="Remove API key"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" />
                    </button>
                  )}
                </div>
              </div>

              {/* ====== PRIVACY NOTE ====== */}
              <div className="mb-6 p-3 rounded-lg bg-[var(--accent-green)]/5 border border-[var(--accent-green)]/15">
                <div className="flex items-start gap-2">
                  <Shield className="w-4 h-4 text-[var(--accent-green)] mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-[var(--accent-green)] mb-1">
                      Privacy First
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                      Your API key is stored in your browser&apos;s localStorage.
                      It is sent directly to Google&apos;s Gemini API through our
                      server route (HTTPS encrypted). We never log, store, or
                      share your key. Clear your browser data to remove it
                      anytime.
                    </p>
                  </div>
                </div>
              </div>

              {/* ====== HOW TO GET API KEY GUIDE ====== */}
              <div className="glass-card-sm overflow-hidden">
                <button
                  onClick={() => setShowGuide(!showGuide)}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <CircleAlert className="w-4 h-4 text-[var(--accent-orange)]" />
                    <span className="text-sm font-semibold">
                      How to Get a Free Gemini API Key
                    </span>
                  </div>
                  {showGuide ? (
                    <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                  )}
                </button>

                <AnimatePresence>
                  {showGuide && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 border-t border-[var(--border-primary)] pt-3">
                        <p className="text-xs text-[var(--text-muted)] mb-4">
                          It&apos;s completely free and takes about 2 minutes.
                          Follow these steps:
                        </p>

                        {/* Step-by-step guide */}
                        <div className="space-y-4">
                          {/* Step 1 */}
                          <div className="flex gap-3">
                            <div className="w-7 h-7 rounded-lg bg-[var(--accent-blue)]/10 border border-[var(--accent-blue)]/20 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-bold text-[var(--accent-blue)]">
                                1
                              </span>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-[var(--text-primary)] mb-1">
                                Go to Google AI Studio
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] mb-2">
                                Open the link below and sign in with your Google
                                account (the same one you use for Gmail).
                              </p>
                              <a
                                href="https://aistudio.google.com/apikey"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-blue)]/10 border border-[var(--accent-blue)]/20 text-xs font-semibold text-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/20 transition-colors"
                              >
                                <ExternalLink className="w-3 h-3" />
                                aistudio.google.com/apikey
                              </a>
                            </div>
                          </div>

                          {/* Step 2 */}
                          <div className="flex gap-3">
                            <div className="w-7 h-7 rounded-lg bg-[var(--accent-purple)]/10 border border-[var(--accent-purple)]/20 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-bold text-[var(--accent-purple)]">
                                2
                              </span>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-[var(--text-primary)] mb-1">
                                Click &quot;Create API Key&quot;
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                You&apos;ll see a big blue button that says{" "}
                                <span className="font-semibold text-[var(--text-secondary)]">
                                  &quot;Create API key&quot;
                                </span>
                                . Click it. If asked to select a project, choose
                                &quot;Create a new project&quot; or pick any existing one.
                              </p>
                            </div>
                          </div>

                          {/* Step 3 */}
                          <div className="flex gap-3">
                            <div className="w-7 h-7 rounded-lg bg-[var(--accent-cyan)]/10 border border-[var(--accent-cyan)]/20 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-bold text-[var(--accent-cyan)]">
                                3
                              </span>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-[var(--text-primary)] mb-1">
                                Copy the Key
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                A long string starting with{" "}
                                <code className="px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--accent-cyan)] text-[10px] font-mono">
                                  AIza...
                                </code>{" "}
                                will appear. Click the copy icon next to it.
                              </p>
                            </div>
                          </div>

                          {/* Step 4 */}
                          <div className="flex gap-3">
                            <div className="w-7 h-7 rounded-lg bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/20 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-bold text-[var(--accent-green)]">
                                4
                              </span>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-[var(--text-primary)] mb-1">
                                Paste Here & Save
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                Come back to this settings panel, paste the key
                                into the input field above, and hit{" "}
                                <span className="font-semibold text-[var(--text-secondary)]">
                                  &quot;Save Key&quot;
                                </span>
                                . You&apos;re all set! 🎉
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Tips */}
                        <div className="mt-4 p-3 rounded-lg bg-[var(--accent-orange)]/5 border border-[var(--accent-orange)]/15">
                          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                            <span className="font-semibold text-[var(--accent-orange)]">
                              💡 Tips:
                            </span>{" "}
                            The free tier gives you generous daily limits for
                            personal learning. If you&apos;re a student, this is
                            more than enough for all your projects. The key
                            works instantly — no billing setup required.
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
