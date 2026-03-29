"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { FileCode2, ChevronDown, Copy, Check, Play } from "lucide-react";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[var(--bg-primary)]">
      <div className="flex items-center gap-2 text-[var(--text-muted)] text-sm">
        <div className="w-4 h-4 border-2 border-[var(--accent-blue)] border-t-transparent rounded-full animate-spin" />
        Loading editor...
      </div>
    </div>
  ),
});

const LANGUAGES = [
  { id: "python", label: "Python" },
  { id: "sql", label: "SQL" },
  { id: "json", label: "JSON" },
  { id: "yaml", label: "YAML" },
  { id: "bash", label: "Bash" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
];

interface CodeEditorPanelProps {
  code: string;
  onCodeChange: (value: string) => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  onRun?: () => void;
  isExecuting?: boolean;
}

export default function CodeEditorPanel({
  code,
  onCodeChange,
  language,
  onLanguageChange,
  onRun,
  isExecuting = false,
}: CodeEditorPanelProps) {
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [copied, setCopied] = useState(false);


  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full">
      {/* ====== TOOLBAR ====== */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] shadow-sm">
        <div className="flex items-center gap-2">
          <FileCode2 className="w-4 h-4 text-[var(--accent-cyan)]" />
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Workspace
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Run Button */}
          {onRun && (
            <button
              onClick={onRun}
              disabled={isExecuting}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-all font-bold text-[10px] uppercase tracking-wider ${
                isExecuting 
                ? "bg-[var(--bg-tertiary)] text-[var(--text-muted)] cursor-not-allowed" 
                : "bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] border border-[var(--accent-blue)]/20 hover:bg-[var(--accent-blue)] hover:text-white"
              }`}
            >
              {isExecuting ? (
                <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              {isExecuting ? "Executing..." : "Run Code"}
            </button>
          )}

          <div className="w-px h-4 bg-[var(--border-primary)] mx-1" />

          {/* Language picker */}
          <div className="relative">
            <button
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-xs text-[var(--text-secondary)] hover:border-[var(--accent-blue)]/40 transition-colors"
            >
              {LANGUAGES.find((l) => l.id === language)?.label || language}
              <ChevronDown className="w-3 h-3" />
            </button>

            {showLangMenu && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute right-0 top-full mt-1 z-50 glass-card-sm py-1 min-w-[120px]"
              >
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => {
                      onLanguageChange(lang.id);
                      setShowLangMenu(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs hover:bg-[var(--bg-hover)] transition-colors ${
                      language === lang.id
                        ? "text-[var(--accent-blue)] font-semibold"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </motion.div>
            )}
          </div>

          {/* Copy button */}
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
            title="Copy code"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[var(--accent-green)]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            )}
          </button>
        </div>
      </div>

      {/* ====== MONACO EDITOR ====== */}
      <div className="flex-1">
        <MonacoEditor
          height="100%"
          language={language}
          value={code}
          onChange={(value) => onCodeChange(value || "")}
          theme="vs-dark"
          onMount={(editor, monaco) => {
            // Add Cmd/Ctrl + Enter shortcut
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
              if (onRun && !isExecuting) onRun();
            });
          }}
          options={{
            fontSize: 14,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            minimap: { enabled: false },
            padding: { top: 16, bottom: 16 },
            scrollBeyondLastLine: false,
            wordWrap: "on",
            lineNumbers: "on",
            renderWhitespace: "selection",
            bracketPairColorization: { enabled: true },
            automaticLayout: true,
            cursorBlinking: "smooth",
            cursorSmoothCaretAnimation: "on",
            smoothScrolling: true,
            tabSize: 4,
            suggestOnTriggerCharacters: true,
            scrollbar: {
              verticalScrollbarSize: 10,
              horizontalScrollbarSize: 10,
            }
          }}
        />
      </div>
    </div>
  );
}

