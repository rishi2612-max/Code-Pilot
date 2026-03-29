"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { X, Trash2, Copy, Check } from "lucide-react";
import { useState } from "react";

export interface TerminalHandle {
  write: (text: string) => void;
  writeln: (text: string) => void;
  clear: () => void;
  focus: () => void;
  getSelection: () => string;
}

interface TerminalPanelProps {
  onClose?: () => void;
  status?: "online" | "offline" | "loading" | "local";
}


const TerminalPanel = forwardRef<TerminalHandle, TerminalPanelProps>(
  ({ onClose, status = "online" }, ref) => {

    const terminalRef = useRef<HTMLDivElement>(null);
    const xtermRef = useRef<Terminal | null>(null);
    const fitAddonRef = useRef<FitAddon | null>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
      if (!terminalRef.current) return;

      // Initialize xterm.js
      const term = new Terminal({
        cursorBlink: true,
        fontSize: 13,
        fontFamily: 'JetBrains Mono, Menlo, Monaco, "Courier New", monospace',
        theme: {
          background: "#0c0c0c",
          foreground: "#d4d4d4",
          cursor: "#51afef",
          selectionBackground: "rgba(81, 175, 239, 0.3)", // Modern blue selection
          black: "#282c34",
          red: "#e06c75",
          green: "#98c379",
          yellow: "#d19a66",
          blue: "#61afef",
          magenta: "#c678dd",
          cyan: "#56b6c2",
          white: "#abb2bf",
        },
        allowTransparency: true,
        convertEol: true, // Crucial for copy-paste to look good
        rightClickSelectsWord: true,
        rows: 10,
      });

      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);

      term.open(terminalRef.current);
      fitAddon.fit();

      xtermRef.current = term;
      fitAddonRef.current = fitAddon;

      term.writeln("\x1b[1;34mWelcome to CodePilot Cloud Terminal\x1b[0m");
      term.writeln("Ready to execute your code...");
      term.writeln("");

      // Handle resize
      const handleResize = () => {
        fitAddon.fit();
      };
      window.addEventListener("resize", handleResize);

      return () => {
        window.removeEventListener("resize", handleResize);
        term.dispose();
      };
    }, []);

    useImperativeHandle(ref, () => ({
      write: (text: string) => {
        xtermRef.current?.write(text);
      },
      writeln: (text: string) => {
        xtermRef.current?.writeln(text);
      },
      clear: () => {
        xtermRef.current?.clear();
        xtermRef.current?.writeln("\x1b[1;34mTerminal Cleared\x1b[0m");
      },
      focus: () => {
        xtermRef.current?.focus();
      },
      getSelection: () => {
        return xtermRef.current?.getSelection() || "";
      }
    }));

    const handleCopy = async () => {
      if (!xtermRef.current) return;
      
      const selection = xtermRef.current.getSelection();
      let textToCopy = selection;

      // If no selection, copy everything currently in the terminal
      if (!selection) {
        // Simple way to get all text:
        // We'll just grab what's in the buffer
         xtermRef.current.selectAll();
         textToCopy = xtermRef.current.getSelection();
         xtermRef.current.clearSelection();
      }

      if (textToCopy) {
        await navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    };

    return (
      <div className="flex flex-col h-full bg-[#0c0c0c] border-t border-[var(--border-primary)] overflow-hidden shadow-2xl">
        {/* Terminal Header */}
        <div className="flex items-center justify-between px-4 py-1.5 border-b border-white/5 bg-[#1a1a1a]">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Terminal / Output</span>
            {status === "offline" && (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--accent-purple)]/10 border border-[var(--accent-purple)]/20 text-[var(--accent-purple)] text-[8px] font-bold uppercase tracking-wider animate-pulse">
                Offline WASM
              </span>
            )}
            {status === "online" && (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--accent-blue)]/10 border border-[var(--accent-blue)]/20 text-[var(--accent-blue)] text-[8px] font-bold uppercase tracking-wider">
                Cloud Engine
              </span>
            )}
            {status === "loading" && (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[8px] font-bold uppercase tracking-wider animate-pulse">
                Loading Runtime...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="p-1.5 rounded hover:bg-white/5 text-[var(--text-muted)] hover:text-white transition-colors flex items-center gap-1.5 group"
              title="Copy Output"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--accent-green)]" />
                  <span className="text-[10px] text-[var(--accent-green)]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">Copy</span>
                </>
              )}
            </button>
            <div className="w-px h-3 bg-white/10 mx-1" />
            <button
              onClick={() => xtermRef.current?.clear()}
              className="p-1 rounded hover:bg-white/5 text-[var(--text-muted)] hover:text-white transition-colors"
              title="Clear Terminal"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-white/5 text-[var(--text-muted)] hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Terminal Container */}
        <div 
          ref={terminalRef} 
          className="flex-1 p-2 overflow-hidden" 
          style={{ minHeight: "150px" }}
        />
      </div>
    );
  }
);


TerminalPanel.displayName = "TerminalPanel";
export default TerminalPanel;
