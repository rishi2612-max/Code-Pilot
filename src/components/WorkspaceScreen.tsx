"use client";

import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  Settings,
} from "lucide-react";
import { Project } from "@/data/projects";
import { TutorMode } from "@/app/page";
import RoadmapPanel from "@/components/RoadmapPanel";
import ChatPanel, { ChatMessage } from "@/components/ChatPanel";
import CodeEditorPanel from "@/components/CodeEditorPanel";
import RateLimitModal from "@/components/RateLimitModal";
import SettingsModal from "@/components/SettingsModal";
import {
  getCachedResponse,
  setCachedResponse,
  getUserApiKey,
  markRateLimited,
} from "@/lib/cache";

interface WorkspaceScreenProps {
  project: Project;
  tutorMode: TutorMode;
  onModeChange: (mode: TutorMode) => void;
  onBack: () => void;
}

// LocalStorage key prefix
const LS_KEY = (projectId: string) => `codepilot_${projectId}`;

function loadState(projectId: string) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LS_KEY(projectId));
    if (!raw) return null;
    const data = JSON.parse(raw);
    return {
      currentStep: data.currentStep ?? 0,
      completedSteps: new Set<string>(data.completedSteps ?? []),
      messages: (data.messages ?? []).map((m: ChatMessage) => ({
        ...m,
        timestamp: new Date(m.timestamp),
      })),
      code: data.code ?? "",
      language: data.language ?? "python",
    };
  } catch {
    return null;
  }
}

function saveState(
  projectId: string,
  state: {
    currentStep: number;
    completedSteps: Set<string>;
    messages: ChatMessage[];
    code: string;
    language: string;
  }
) {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    LS_KEY(projectId),
    JSON.stringify({
      currentStep: state.currentStep,
      completedSteps: Array.from(state.completedSteps),
      messages: state.messages,
      code: state.code,
      language: state.language,
    })
  );
}

export default function WorkspaceScreen({
  project,
  tutorMode,
  onModeChange,
  onBack,
}: WorkspaceScreenProps) {
  // Load persisted state
  const saved = loadState(project.id);

  const [currentStep, setCurrentStep] = useState(saved?.currentStep ?? 0);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(
    saved?.completedSteps ?? new Set()
  );
  const [messages, setMessages] = useState<ChatMessage[]>(
    saved?.messages ?? []
  );
  const [code, setCode] = useState(saved?.code ?? "# Start coding here...\n");
  const [language, setLanguage] = useState(saved?.language ?? "python");
  const [isLoading, setIsLoading] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(true);

  // Modal states
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Auto-save on state change
  useEffect(() => {
    saveState(project.id, {
      currentStep,
      completedSteps,
      messages,
      code,
      language,
    });
  }, [project.id, currentStep, completedSteps, messages, code, language]);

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
                  color:
                    tutorMode === "mentor"
                      ? "white"
                      : "var(--text-muted)",
                }}
              >
                <GraduationCap
                  className="w-3.5 h-3.5 mr-1"
                  style={{
                    color:
                      tutorMode === "mentor"
                        ? "white"
                        : "var(--text-muted)",
                  }}
                />
                Mentor
              </button>
              <button
                onClick={() => onModeChange("guide")}
                className="mode-toggle-label"
                style={{
                  color:
                    tutorMode === "guide"
                      ? "white"
                      : "var(--text-muted)",
                }}
              >
                <BookOpen
                  className="w-3.5 h-3.5 mr-1"
                  style={{
                    color:
                      tutorMode === "guide"
                        ? "white"
                        : "var(--text-muted)",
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

      {/* ====== MAIN CONTENT ====== */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT: Roadmap + Chat */}
        <div className="flex flex-col border-r border-[var(--border-primary)]" style={{ width: "380px", minWidth: "320px" }}>
          {/* Roadmap (collapsible) */}
          <div
            className={`border-b border-[var(--border-primary)] overflow-hidden transition-all ${
              showRoadmap ? "max-h-[45%]" : "max-h-[42px]"
            }`}
          >
            <RoadmapPanel
              steps={project.roadmap}
              currentStepIndex={currentStep}
              completedSteps={completedSteps}
              onStepClick={(idx) => setCurrentStep(idx)}
            />
          </div>

          {/* Chat */}
          <div className="flex-1 overflow-hidden">
            <ChatPanel
              messages={messages}
              isLoading={isLoading}
              tutorMode={tutorMode}
              onSendMessage={handleSendMessage}
              currentStepTitle={currentStepData.title}
            />
          </div>
        </div>

        {/* RIGHT: Code Editor */}
        <div className="flex-1 overflow-hidden">
          <CodeEditorPanel
            code={code}
            onCodeChange={setCode}
            language={language}
            onLanguageChange={setLanguage}
          />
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
