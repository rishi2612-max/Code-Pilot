"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Circle,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { RoadmapStep } from "@/data/projects";
import { useState } from "react";

interface RoadmapPanelProps {
  steps: RoadmapStep[];
  currentStepIndex: number;
  completedSteps: Set<string>;
  onStepClick: (index: number) => void;
}

const PHASE_LABEL: Record<string, string> = {
  setup: "Setup",
  build: "Build",
  integrate: "Integrate",
  deploy: "Deploy",
};

export default function RoadmapPanel({
  steps,
  currentStepIndex,
  completedSteps,
  onStepClick,
}: RoadmapPanelProps) {
  const [collapsed, setCollapsed] = useState(false);

  // Group steps by phase
  const phases = steps.reduce((acc, step, idx) => {
    if (!acc[step.phase]) acc[step.phase] = [];
    acc[step.phase].push({ step, idx });
    return acc;
  }, {} as Record<string, { step: RoadmapStep; idx: number }[]>);

  const completedCount = completedSteps.size;
  const totalCount = steps.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="flex flex-col h-full">
      {/* ====== HEADER ====== */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-primary)]">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold">Roadmap</span>
          <span className="text-xs text-[var(--text-muted)]">
            {completedCount}/{totalCount}
          </span>
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
        >
          {collapsed ? (
            <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
          ) : (
            <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" />
          )}
        </button>
      </div>

      {/* ====== PROGRESS BAR ====== */}
      <div className="px-4 pt-3 pb-2">
        <div className="w-full h-1.5 rounded-full bg-[var(--bg-tertiary)] overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)]"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* ====== STEP LIST ====== */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="flex-1 overflow-y-auto px-4 pb-4"
          >
            {Object.entries(phases).map(([phase, items]) => (
              <div key={phase} className="mb-4">
                <div className="flex items-center gap-2 mb-2 mt-2">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md phase-${phase}`}
                  >
                    {PHASE_LABEL[phase]}
                  </span>
                </div>

                <div className="relative ml-3 pl-4 border-l border-[var(--border-primary)]">
                  {items.map(({ step, idx }) => {
                    const isCompleted = completedSteps.has(step.id);
                    const isCurrent = idx === currentStepIndex;

                    return (
                      <motion.button
                        key={step.id}
                        onClick={() => onStepClick(idx)}
                        whileHover={{ x: 2 }}
                        className={`relative w-full text-left mb-2 p-2.5 rounded-lg transition-all duration-200 ${
                          isCurrent
                            ? "bg-[var(--glow-blue)] border border-[var(--accent-blue)]/30"
                            : "hover:bg-[var(--bg-hover)]"
                        }`}
                      >
                        {/* Node on timeline */}
                        <div
                          className={`absolute -left-[calc(1rem+7px)] top-3 w-3.5 h-3.5 rounded-full border-2 ${
                            isCompleted
                              ? "bg-[var(--accent-green)] border-[var(--accent-green)]"
                              : isCurrent
                              ? "bg-[var(--accent-blue)] border-[var(--accent-blue)] pulse-glow"
                              : "bg-[var(--bg-tertiary)] border-[var(--border-accent)]"
                          }`}
                        />

                        <div className="flex items-start gap-2">
                          {isCompleted ? (
                            <CheckCircle2 className="w-4 h-4 text-[var(--accent-green)] mt-0.5 flex-shrink-0" />
                          ) : isCurrent ? (
                            <Circle className="w-4 h-4 text-[var(--accent-blue)] mt-0.5 flex-shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-[var(--text-muted)] mt-0.5 flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-xs font-semibold leading-snug ${
                                isCompleted
                                  ? "text-[var(--accent-green)]"
                                  : isCurrent
                                  ? "text-[var(--text-primary)]"
                                  : "text-[var(--text-secondary)]"
                              }`}
                            >
                              {step.title}
                            </p>
                            {isCurrent && (
                              <motion.p
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                className="text-[11px] text-[var(--text-muted)] mt-1 leading-relaxed"
                              >
                                {step.description}
                              </motion.p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 mt-1 ml-6">
                          <Clock className="w-3 h-3 text-[var(--text-muted)]" />
                          <span className="text-[10px] text-[var(--text-muted)]">
                            ~{step.estimatedMinutes}min
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
