"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, 
  Sparkles, 
  Cloud, 
  Brain, 
  ArrowRight, 
  Loader2, 
  AlertCircle 
} from "lucide-react";
import { Project } from "@/data/projects";
import { getUserApiKey } from "@/lib/cache";
import { createClient } from "@/utils/supabase/client";

interface CustomProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectGenerated: (project: Project) => void;
}

const LOADING_STEPS = [
  "Analyzing your project idea...",
  "Architecting the roadmap phases...",
  "Identifying key technologies...",
  "Sequencing build steps...",
  "Structuring deployment strategy...",
  "Refining the tutor logic...",
];

export default function CustomProjectModal({
  isOpen,
  onClose,
  onProjectGenerated,
}: CustomProjectModalProps) {
  const [idea, setIdea] = useState("");
  const [includeCloud, setIncludeCloud] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!idea.trim()) return;

    setIsLoading(true);
    setError(null);
    setLoadingStep(0);

    // Rotation through loading steps
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 2000);

    try {
      const userApiKey = getUserApiKey();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (userApiKey) {
        headers["x-user-api-key"] = userApiKey;
      }

      const response = await fetch("/api/projects/generate", {
        method: "POST",
        headers,
        body: JSON.stringify({ idea, includeCloud }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate roadmap.");
      }

      const project: Project = await response.json();
      
      // Save to Supabase if logged in
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("custom_roadmaps").insert({
          user_id: user.id,
          project_data: project,
        });
      }

      onProjectGenerated(project);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
      clearInterval(interval);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div 
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative glass-card max-w-xl w-full p-8 overflow-hidden"
        >
          {isLoading && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-md z-20 flex flex-col items-center justify-center p-8 text-center">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full border-4 border-[var(--accent-purple)]/20 border-t-[var(--accent-purple)] animate-spin" />
                <Brain className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-[var(--accent-purple)] animate-pulse" />
              </div>
              <h3 className="text-xl font-bold mb-2">Generating Your Path</h3>
              <p className="text-sm text-[var(--text-muted)] animate-pulse">
                {LOADING_STEPS[loadingStep]}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-[var(--accent-blue)]/10">
                <Sparkles className="w-6 h-6 text-[var(--accent-blue)]" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Custom Project</h2>
                <p className="text-sm text-[var(--text-muted)]">AI will design your unique roadmap</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
            >
              <X className="w-5 h-5 text-[var(--text-muted)]" />
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold mb-2 ml-1 text-[var(--text-primary)]">
                What do you want to build?
              </label>
              <textarea 
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="e.g., A real-time sentiment analyzer for Twitter... or A house price prediction model with a Python backend..."
                className="w-full h-32 px-4 py-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] focus:border-[var(--accent-blue)] outline-none transition-all resize-none text-sm leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--accent-cyan)]/5 border border-[var(--accent-cyan)]/20">
              <div className="flex items-center gap-3">
                <Cloud className="w-5 h-5 text-[var(--accent-cyan)]" />
                <div>
                  <p className="text-sm font-semibold">Include Cloud Deployment?</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Add steps for AWS, GCP, or Azure</p>
                </div>
              </div>
              <button 
                onClick={() => setIncludeCloud(!includeCloud)}
                className={`w-12 h-6 rounded-full transition-all relative ${includeCloud ? 'bg-[var(--accent-cyan)]' : 'bg-gray-700'}`}
              >
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${includeCloud ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            <button 
              onClick={handleGenerate}
              disabled={!idea.trim() || isLoading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] text-white font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 group"
            >
              Generate Roadmap
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
