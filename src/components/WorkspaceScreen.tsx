"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  Settings,
  Cloud,
  CloudOff,
  RefreshCw,
  Database,
  Terminal as TerminalIcon,
} from "lucide-react";
import { Project } from "@/data/projects";
import { TutorMode } from "@/app/page";
import RoadmapPanel from "@/components/RoadmapPanel";
import ChatPanel, { ChatMessage } from "@/components/ChatPanel";
import CodeEditorPanel from "@/components/CodeEditorPanel";
import RateLimitModal from "@/components/RateLimitModal";
import SettingsModal from "@/components/SettingsModal";
import TerminalPanel, { TerminalHandle } from "@/components/TerminalPanel";
import {
  getCachedResponse,
  setCachedResponse,
  getUserApiKey,
  markRateLimited,
} from "@/lib/cache";
import { saveProjectProgress, loadProjectProgress } from "@/lib/database";
import { createClient } from "@/utils/supabase/client";

interface WorkspaceScreenProps {
  project: Project;
  tutorMode: TutorMode;
  onModeChange: (mode: TutorMode) => void;
  onBack: () => void;
}

export default function WorkspaceScreen({
  project,
  tutorMode,
  onModeChange,
  onBack,
}: WorkspaceScreenProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [code, setCode] = useState("# Start coding here...\n");
  const [language, setLanguage] = useState("python");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [showRoadmap, setShowRoadmap] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"synced" | "saving" | "error" | "local">("synced");
  const [authState, setAuthState] = useState<{ user: any; checked: boolean }>({ user: null, checked: false });
  const [hasRemoteChange, setHasRemoteChange] = useState(false);
  const [lastServerUpdate, setLastServerUpdate] = useState<string | null>(null);

  // Modal states
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const terminalRef = useRef<TerminalHandle>(null);
  
  // Offline WASM Runtime (Pyodide)
  const [pyodide, setPyodide] = useState<any>(null);
  const [isPyodideLoading, setIsPyodideLoading] = useState(false);



  // 1. Load Pyodide for Offline Mode
  useEffect(() => {
    const initPyodide = async () => {
      if (typeof window !== "undefined" && (window as any).loadPyodide && !pyodide && !isPyodideLoading) {
        setIsPyodideLoading(true);
        try {
          const loaded = await (window as any).loadPyodide({
            indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/",
          });
          
          // Inject CodePilot Network Helpers
          await loaded.runPythonAsync(`
import pyodide
from pyodide.http import pyfetch

async def codepilot_download(url, filename):
    \"\"\"Download a file via the CodePilot CORS Proxy\"\"\"
    try:
        # Use relative URL for the proxy
        proxy_url = f"/api/proxy?url={url}"
        response = await pyfetch(proxy_url)
        if response.status == 200:
            with open(filename, "wb") as f:
                f.write(await response.bytes())
            print(f"✅ Successfully downloaded {filename} via proxy.")
        else:
            print(f"❌ Failed to download {filename} (Status: {response.status})")
    except Exception as e:
        print(f"⚠️ Download Error: {str(e)}")

# Make it globally available
import __main__
__main__.codepilot_download = codepilot_download
          `);

          setPyodide(loaded);
        } catch (err) {
          console.error("Failed to load Pyodide:", err);
        } finally {
          setIsPyodideLoading(false);
        }


      }
    };
    initPyodide();
  }, [pyodide, isPyodideLoading]);

  // Load state on mount

  useEffect(() => {
    const loadInitialState = async () => {
      setIsInitialLoading(true);
      
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      setAuthState({ user, checked: true });

      if (user) {
        const cloudState = await loadProjectProgress(project.id);
        if (cloudState) {
          setCurrentStep(cloudState.currentStep);
          setCompletedSteps(cloudState.completedSteps);
          setMessages(cloudState.messages);
          setCode(cloudState.code);
          setLanguage(cloudState.language || "python");
          setLastServerUpdate(cloudState.updated_at || null);
          setIsInitialLoading(false);
          return;
        }
      }

      // 2. Fallback to Local Storage
      const saved = localStorage.getItem(`codepilot_progress_${project.id}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setCurrentStep(parsed.currentStep);
          setCompletedSteps(new Set(parsed.completedSteps));
          setMessages(parsed.messages);
          setCode(parsed.code);
          setLanguage(parsed.language || "python");
        } catch (e) {
          console.error("Failed to parse saved state", e);
        }
      }
      setIsInitialLoading(false);
    };

    loadInitialState();
  }, [project.id]);

  // Realtime Subscription
  useEffect(() => {
    if (!authState.user || !project.id) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`sync-project-${project.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "user_projects",
          filter: `project_id=eq.${project.id}`,
        },
        (payload) => {
          const remoteUpdateAt = payload.new.updated_at;
          // If remote update is newer than our last known update, flag it
          if (remoteUpdateAt && remoteUpdateAt !== lastServerUpdate) {
            setHasRemoteChange(true);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [authState.user, project.id, lastServerUpdate]);

  // Handle Cloud Refresh
  const handleCloudRefresh = async () => {
    const cloudState = await loadProjectProgress(project.id);
    if (cloudState) {
      setCurrentStep(cloudState.currentStep);
      setCompletedSteps(cloudState.completedSteps);
      setMessages(cloudState.messages);
      setCode(cloudState.code);
      setLanguage(cloudState.language || "python");
      setLastServerUpdate(cloudState.updated_at || null);
      setHasRemoteChange(false);
      setSaveStatus("synced");
    }
  };

  // 2. Auto-save whenever state changes
  useEffect(() => {
    if (isInitialLoading || !authState.checked || hasRemoteChange) return;

    const stateToSave = {
      currentStep,
      completedSteps: Array.from(completedSteps),
      messages,
      code,
      language,
    };

    // Always save to localStorage as backup
    localStorage.setItem(
      `codepilot_progress_${project.id}`,
      JSON.stringify(stateToSave)
    );

    if (!authState.user) {
      setSaveStatus("local");
      return;
    }

    // Save to Supabase (debounced)
    setSaveStatus("saving");
    const saveToCloud = async () => {
      try {
        const result: any = await saveProjectProgress(project.id, {
          currentStep,
          completedSteps,
          messages,
          code,
          language
        });
        
        if (result.error) {
          setSaveStatus("error");
          console.error("Auto-save failed:", result.error);
        } else {
          setSaveStatus("synced");
          // Update our local tracking of the server timestamp
          const { data } = result;
          if (data?.[0]?.updated_at) {
            setLastServerUpdate(data[0].updated_at);
          }
        }
      } catch (err) {
        setSaveStatus("error");
        console.error("Auto-save exception:", err);
      }
    };

    const timer = setTimeout(saveToCloud, 2000);
    return () => clearTimeout(timer);
  }, [project.id, currentStep, completedSteps, messages, code, language, isInitialLoading, authState, hasRemoteChange]);


  // ====== CODE EXECUTION ======
  const handleRunCode = async () => {
    if (isExecuting) return;
    
    setIsExecuting(true);
    setShowTerminal(true);

    if (terminalRef.current) {
      terminalRef.current.clear();
      terminalRef.current.writeln(`\x1b[1;32m> Initializing ${language} runtime...\x1b[0m`);
    }

    // 1. OFFLINE PYTHON (Pyodide)
    if (language === "python" && pyodide) {
      try {
        terminalRef.current?.writeln(`\x1b[1;34m[Mode: Offline WASM]\x1b[0m`);
        
        // Auto-load packages from imports (e.g., pandas, numpy)
        terminalRef.current?.writeln(`\x1b[1;30mChecking for required packages...\x1b[0m`);
        await pyodide.loadPackagesFromImports(code);
        
        // Redirect stdout/stderr to terminal
        pyodide.setStdout({
          batched: (str: string) => terminalRef.current?.write(str + "\r\n"),
        });
        pyodide.setStderr({
          batched: (str: string) => terminalRef.current?.write(`\x1b[1;31m${str}\x1b[0m\r\n`),
        });

        await pyodide.runPythonAsync(code);
        terminalRef.current?.writeln(`\r\n\x1b[1;32mExecution finished successfully.\x1b[0m`);
      } catch (err: any) {
        terminalRef.current?.writeln(`\x1b[1;31mPython Error: ${err.message}\x1b[0m`);
      } finally {
        setIsExecuting(false);
      }
      return;
    }


    // 2. OFFLINE JAVASCRIPT
    if (language === "javascript") {
      try {
        terminalRef.current?.writeln(`\x1b[1;34m[Mode: Local Browser]\x1b[0m`);
        
        // Mocking console.log to write to terminal
        const originalLog = console.log;
        console.log = (...args) => {
          terminalRef.current?.write(args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ') + "\r\n");
          originalLog(...args);
        };

        eval(code);
        
        console.log = originalLog; // Restore
        terminalRef.current?.writeln(`\r\n\x1b[1;32mExecution finished.\x1b[0m`);
      } catch (err: any) {
        terminalRef.current?.writeln(`\x1b[1;31mJS Error: ${err.message}\x1b[0m`);
      } finally {
        setIsExecuting(false);
      }
      return;
    }

    // 3. CLOUD / LOCAL BACKEND FALLBACK (for TS, Bash, etc)
    try {
      terminalRef.current?.writeln(`\x1b[1;34m[Mode: Backend Server]\x1b[0m`);
      const response = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language }),
      });

      const data = await response.json();

      if (terminalRef.current) {
        if (data.error) {
          terminalRef.current.writeln(`\x1b[1;31mError: ${data.error}\x1b[0m`);
        } else if (data.run) {
          const { stdout, stderr, output, code: exitCode } = data.run;
          if (stdout) terminalRef.current.write(stdout);
          if (stderr) terminalRef.current.write(`\x1b[31m${stderr}\x1b[0m`);
          if (!stdout && !stderr && output) terminalRef.current.write(output);
          terminalRef.current.writeln(`\r\n\x1b[1;30m--------------------------------\x1b[0m`);
          terminalRef.current.writeln(`\x1b[1;34mProcess finished with code ${exitCode}\x1b[0m`);
        }
      }
    } catch (err: any) {
      terminalRef.current?.writeln(`\x1b[1;31mExecution failed: ${err.message}\x1b[0m`);
    } finally {
      setIsExecuting(false);
    }
  };




  // Auto-send welcome message on first visit
  useEffect(() => {
    if (messages.length === 0) {
      const step = project.roadmap[currentStep];
      const welcomeMsg: ChatMessage = {
        id: "welcome",
        role: "assistant",
        content: getWelcomeMessage(project, step.title, tutorMode),
        timestamp: new Date(),
      };
      setMessages([welcomeMsg]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSendMessage = useCallback(
    async (userMessage: string) => {
      const step = project.roadmap[currentStep];

      const newUserMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: userMessage,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, newUserMsg]);
      setIsLoading(true);

      // Check cache first (especially useful for Guide mode)
      const cached = getCachedResponse(
        project.id,
        step.id,
        tutorMode,
        userMessage
      );
      if (cached) {
        const cachedMsg: ChatMessage = {
          id: `ai-cached-${Date.now()}`,
          role: "assistant",
          content: cached,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, cachedMsg]);
        setIsLoading(false);
        return;
      }

      try {
        // Get user's BYOK key if available
        const userApiKey = getUserApiKey();

        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (userApiKey) {
          headers["x-user-api-key"] = userApiKey;
        }

        const response = await fetch("/api/chat", {
          method: "POST",
          headers,
          body: JSON.stringify({
            message: userMessage,
            mode: tutorMode,
            projectTitle: project.title,
            currentStep: step.title,
            stepDescription: step.description,
            currentStepIndex: currentStep,
            totalSteps: project.roadmap.length,
            code,
            language,
            chatHistory: messages.slice(-10).map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),

        });

        // Handle rate limiting (429)
        if (response.status === 429) {
          markRateLimited();
          setShowRateLimitModal(true);

          const rateLimitMsg: ChatMessage = {
            id: `ratelimit-${Date.now()}`,
            role: "assistant",
            content:
              "⚠️ **API rate limit reached.** Your progress is saved. You can wait for the quota to reset or add your own API key in Settings.",
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, rateLimitMsg]);
          setIsLoading(false);
          return;
        }

        const data = await response.json();
        const aiContent =
          data.response ||
          "I'm sorry, I couldn't process that. Please try again.";

        // Cache the response for future reuse
        setCachedResponse(
          project.id,
          step.id,
          tutorMode,
          userMessage,
          aiContent
        );

        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: aiContent,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } catch (error) {
        const errorMsg: ChatMessage = {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            "⚠️ **Connection issue.** Make sure the server is running. Check the terminal for errors.",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        setIsLoading(false);
      }
    },
    [currentStep, tutorMode, project, code, language, messages]
  );

  // Handle automated Next Part request (Guide Mode)
  const handleRequestNextPart = useCallback(() => {
    if (!project || isLoading || currentStep >= project.roadmap.length) return;
    
    const step = project.roadmap[currentStep];
    const message = `I'm ready for the **next part** of our current step: **${step.title}**. \n\nPlease provide the next code part, explanation, or tell me what to do next in this phase!`;
    
    handleSendMessage(message);
  }, [project, currentStep, isLoading, handleSendMessage]);



  const handleMarkComplete = () => {
    const step = project.roadmap[currentStep];
    const updated = new Set(completedSteps);
    updated.add(step.id);
    setCompletedSteps(updated);

    if (currentStep < project.roadmap.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);

      const progressMsg: ChatMessage = {
        id: `progress-${Date.now()}`,
        role: "assistant",
        content: `✅ **Step completed!** Moving to: **${project.roadmap[nextStep].title}**\n\n${project.roadmap[nextStep].description}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, progressMsg]);
    } else {
      const doneMsg: ChatMessage = {
        id: `done-${Date.now()}`,
        role: "assistant",
        content: `🎉 **Congratulations!** You've completed the entire **${project.shortTitle}** project! All ${project.roadmap.length} steps are done. Amazing job!`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, doneMsg]);
    }
  };

  const currentStepData = project.roadmap[currentStep];

  return (
    <div className="h-screen flex flex-col bg-[var(--bg-primary)]">
      {/* ====== MODALS ====== */}
      <RateLimitModal
        isOpen={showRateLimitModal}
        onClose={() => setShowRateLimitModal(false)}
        onOpenSettings={() => setShowSettingsModal(true)}
      />
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
      />

      {/* ====== TOP BAR ====== */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)]">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" />
          </button>
          <div>
            <h1 className="text-sm font-bold text-[var(--text-primary)] truncate max-w-[300px]">
              {project.shortTitle}
            </h1>
            <p className="text-[10px] text-[var(--text-muted)]">
              Step {currentStep + 1} of {project.roadmap.length} ·{" "}
              {currentStepData.title}
            </p>
          </div>
          
          {/* SYNC STATUS INDICATOR */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--bg-tertiary)] border border-[var(--border-primary)] ml-2 shadow-sm">
            {saveStatus === "saving" && (
              <>
                <RefreshCw className="w-3 h-3 text-[var(--accent-blue)] animate-spin" />
                <span className="text-[9px] font-medium text-[var(--text-muted)]">Saving...</span>
              </>
            )}
            {saveStatus === "synced" && (
              <>
                <Cloud className="w-3 h-3 text-[var(--accent-green)]" />
                <span className="text-[9px] font-medium text-[var(--accent-green)]">Cloud Saved</span>
              </>
            )}
            {saveStatus === "error" && (
              <>
                <CloudOff className="w-3 h-3 text-red-400" />
                <span className="text-[9px] font-medium text-red-400">Save Error</span>
              </>
            )}
            {saveStatus === "local" && (
              <>
                <Database className="w-3 h-3 text-[var(--text-muted)]" />
                <span className="text-[9px] font-medium text-[var(--text-muted)]">Local only</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* SETTINGS BUTTON */}
          <button
            onClick={() => setShowSettingsModal(true)}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4 text-[var(--text-muted)]" />
          </button>

          {/* MODE TOGGLE */}
          <div className="mode-toggle">
            <div
              className="mode-toggle-slider"
              style={{ left: tutorMode === "mentor" ? "2px" : "calc(50%)" }}
            />
            <div className="flex h-full">
              <button
                onClick={() => onModeChange("mentor")}
                className="mode-toggle-label"
                style={{
                  color: tutorMode === "mentor" ? "white" : "var(--text-muted)",
                }}
              >
                <GraduationCap
                  className="w-3.5 h-3.5 mr-1"
                  style={{
                    color: tutorMode === "mentor" ? "white" : "var(--text-muted)",
                  }}
                />
                Mentor
              </button>
              <button
                onClick={() => onModeChange("guide")}
                className="mode-toggle-label"
                style={{
                  color: tutorMode === "guide" ? "white" : "var(--text-muted)",
                }}
              >
                <BookOpen
                  className="w-3.5 h-3.5 mr-1"
                  style={{
                    color: tutorMode === "guide" ? "white" : "var(--text-muted)",
                  }}
                />
                Guide
              </button>
            </div>
          </div>

          {/* Mark step complete */}
          <button
            onClick={handleMarkComplete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-green)]/10 border border-[var(--accent-green)]/25 text-[var(--accent-green)] text-xs font-semibold hover:bg-[var(--accent-green)]/20 transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Complete Step
          </button>
        </div>
      </div>

      {/* CLOUD UPDATE BANNER */}
      <AnimatePresence>
        {hasRemoteChange && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-[var(--accent-blue)]/5 border-b border-[var(--accent-blue)]/20 overflow-hidden"
          >
            <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[var(--accent-blue)]" />
                <p className="text-xs font-medium text-[var(--text-primary)]">Newer progress detected in the cloud from another session.</p>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleCloudRefresh}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-blue)] text-white text-[10px] font-bold hover:opacity-90 active:scale-95 transition-all shadow-sm"
                >
                  <RefreshCw className="w-3 h-3 text-white" />
                  Sync Best Version
                </button>
                <button 
                  onClick={() => setHasRemoteChange(false)}
                  className="p-1 px-2 rounded-md hover:bg-[var(--bg-hover)] text-[10px] text-[var(--text-muted)] transition-colors font-medium"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ====== MAIN CONTENT ====== */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT: AI Mentor / Chat */}
        <div 
          className="flex flex-col border-r border-[var(--border-primary)] shadow-2xl z-20" 
          style={{ width: "360px", minWidth: "360px" }}
        >
          <div className="px-4 py-2 border-b border-[var(--border-primary)] bg-[var(--bg-tertiary)]/50 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">AI Mentor / Tutor</span>
            <div 
              className={`w-1.5 h-1.5 rounded-full ${isLoading ? "bg-amber-400 animate-pulse" : "bg-[var(--accent-green)]"}`} 
            />
          </div>
          <div className="flex-1 overflow-hidden h-full flex flex-col">
            <ChatPanel
              messages={messages}
              isLoading={isLoading}
              tutorMode={tutorMode}
              onSendMessage={handleSendMessage}
              onRequestNextStep={handleRequestNextPart}
              canRequestNextStep={currentStep < project.roadmap.length}
              currentStepTitle={currentStepData.title}
            />

          </div>

        </div>

        {/* CENTER: Code Editor Workspace */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative group">
          <div className="flex-1 overflow-hidden relative min-h-0">
            <CodeEditorPanel
              code={code}
              onCodeChange={setCode}
              language={language}
              onLanguageChange={setLanguage}
              onRun={handleRunCode}
              isExecuting={isExecuting}
            />
          </div>

          {/* TERMINAL PANEL (Pinned to Bottom) */}
          <AnimatePresence>
            {showTerminal && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: "240px" }}
                exit={{ height: 0 }}
                className="z-30 shrink-0 border-t border-[var(--border-primary)] shadow-2xl bg-[var(--bg-secondary)]"
              >
                <TerminalPanel 
                  ref={terminalRef} 
                  onClose={() => setShowTerminal(false)} 
                  status={
                    isPyodideLoading ? "loading" :
                    (language === "python" && pyodide) || language === "javascript" ? "offline" : 
                    "online"
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>



          {/* Terminal Toggle Button (hidden when terminal open) */}
          {!showTerminal && (
            <button
              onClick={() => setShowTerminal(true)}
              className="absolute bottom-4 right-4 p-2.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-primary)] shadow-xl text-[var(--accent-blue)] hover:scale-110 transition-all z-40 group"
              title="Open Terminal"
            >
              <TerminalIcon className="w-5 h-5" />
              <span className="absolute right-full mr-2 px-2 py-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-primary)] text-[10px] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Open Terminal</span>
            </button>
          )}
        </div>


        {/* RIGHT: Project Roadmap Side Bar */}
        <div 
          className="flex flex-col border-l border-[var(--border-primary)] bg-[var(--bg-secondary)]" 
          style={{ width: "300px", minWidth: "300px" }}
        >
          <div className="px-4 py-2 border-b border-[var(--border-primary)] bg-[var(--bg-tertiary)]/50">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">Roadmap / Progress</span>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <RoadmapPanel
              steps={project.roadmap}
              currentStepIndex={currentStep}
              completedSteps={completedSteps}
              onStepClick={(idx) => setCurrentStep(idx)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}


function getWelcomeMessage(
  project: Project,
  stepTitle: string,
  mode: TutorMode
): string {
  if (mode === "mentor") {
    return `# Welcome to ${project.shortTitle}! 🚀

I'm your **Mentor**. I won't hand you the answers — I'll guide your thinking.

**Current Step:** ${stepTitle}

${project.roadmap[0].description}

Let's start! What's your plan for this step? What do you think needs to happen first?`;
  }

  return `# Welcome to ${project.shortTitle}! 🚀

I'm your **Guide**. I'll give you the exact code you need, line by line, with explanations.

**Current Step:** ${stepTitle}

${project.roadmap[0].description}

Type **"ready"** or **"start"** and I'll show you the first piece of code to write!`;
}
