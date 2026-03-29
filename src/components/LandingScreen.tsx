import { motion } from "framer-motion";
import {
  Workflow,
  BarChart3,
  Activity,
  Film,
  Sparkles,
  ArrowRight,
  Plus,
  Rocket,
  Brain,
  Code2,
  Zap,
  FlaskConical,
  MessageSquare,
  Database,
  Globe,
  Layers,
  Cpu,
  Cloud,
  Search,
  Terminal,
  Settings,
  Shield,
  Loader2,
  Trash2,
} from "lucide-react";
import { BUILT_IN_PROJECTS, Project } from "@/data/projects";
import CustomProjectModal from "./CustomProjectModal";
import AccountMenu from "./AccountMenu";
import { useState, useEffect } from "react";
import { loadCustomRoadmaps } from "@/lib/database";
import { createClient } from "@/utils/supabase/client";

const ICON_MAP: Record<string, React.ElementType> = {
  Workflow,
  BarChart3,
  Activity,
  Film,
  Database,
  Globe,
  Layers,
  Cpu,
  Cloud,
  Search,
  Terminal,
  Settings,
  Shield,
  Zap,
  FlaskConical,
  MessageSquare,
};

interface LandingScreenProps {
  onSelectProject: (project: Project) => void;
}

export default function LandingScreen({ onSelectProject }: LandingScreenProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customProjects, setCustomProjects] = useState<Project[]>([]);

  // Load custom projects from localStorage
  useEffect(() => {
    const loadProjects = async () => {
      // 1. Load from localStorage
      const local = localStorage.getItem("codepilot_custom_projects");
      let localProjects: Project[] = [];
      if (local) {
        try { localProjects = JSON.parse(local); } catch (e) {}
      }

      // 2. Load from Supabase (if logged in)
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const cloudProjects = await loadCustomRoadmaps();
        // Merge them, unique by ID
        const combined = [...cloudProjects];
        localProjects.forEach(p => {
          if (!combined.find(cp => cp.id === p.id)) {
            combined.push(p);
          }
        });
        setCustomProjects(combined);
      } else {
        setCustomProjects(localProjects);
      }
    };

    loadProjects();
  }, []);

  const handleProjectGenerated = (newProject: Project) => {
    const updated = [newProject, ...customProjects];
    setCustomProjects(updated);
    localStorage.setItem("codepilot_custom_projects", JSON.stringify(updated));
    onSelectProject(newProject);
  };

  const handleProjectDelete = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation(); // Don't trigger the card's onClick
    
    if (confirm("Are you sure you want to delete this project? All progress will be lost.")) {
      const { deleteProject } = await import("@/lib/database");
      const { error } = await deleteProject(projectId);
      
      if (!error) {
        // 1. Update state
        const updated = customProjects.filter(p => p.id !== projectId);
        setCustomProjects(updated);
        
        // 2. Update localStorage
        localStorage.setItem("codepilot_custom_projects", JSON.stringify(updated));
        localStorage.removeItem(`codepilot_progress_${projectId}`);
      } else {
        alert("Failed to delete project. Please try again.");
      }
    }
  };


  // Merge and de-duplicate all projects by ID
  const allProjectsMap = new Map<string, Project>();
  
  // Add custom projects first (so they overwrite built-ins if IDs match)
  customProjects.forEach(p => allProjectsMap.set(p.id, p));
  // Add built-in projects only if they don't exist yet
  BUILT_IN_PROJECTS.forEach(p => {
    if (!allProjectsMap.has(p.id)) {
      allProjectsMap.set(p.id, p);
    }
  });

  const allProjects = Array.from(allProjectsMap.values());


  return (
    <>
      {/* ====== HEADER / ACCOUNT ====== */}
      <div className="fixed top-6 right-6 z-[60]">
        <AccountMenu />
      </div>

      <div className="h-screen overflow-y-auto bg-grid relative">
        {/* ====== ANIMATED BG ORBS ====== */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-[var(--accent-blue)] opacity-[0.07] rounded-full blur-[120px]" />
          <div className="absolute top-1/3 -right-32 w-80 h-80 bg-[var(--accent-purple)] opacity-[0.07] rounded-full blur-[100px]" />
          <div className="absolute -bottom-20 left-1/2 w-72 h-72 bg-[var(--accent-cyan)] opacity-[0.05] rounded-full blur-[100px]" />
        </div>

        {/* ====== HERO ====== */}
        <div className="relative z-10 flex flex-col items-center pt-16 pb-8 px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex items-center gap-2 mb-6"
          >
            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)] flex items-center justify-center">
                <Rocket className="w-6 h-6 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--accent-green)] rounded-full border-2 border-[var(--bg-primary)] animate-pulse" />
            </div>
            <span className="text-2xl font-bold tracking-tight">
              Code<span className="gradient-text">Pilot</span>
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-5xl font-extrabold text-center max-w-3xl leading-tight mb-4"
          >
            Build Real Projects with an{" "}
            <span className="gradient-text">AI Mentor</span> by Your Side
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-[var(--text-secondary)] text-center max-w-xl text-lg mb-10"
          >
            No more passive tutorials. Pick a project, choose your learning
            style, and start building — line by line, with AI guiding every step.
          </motion.p>

          {/* ====== FEATURE PILLS ====== */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap justify-center gap-3 mb-14"
          >
            {[
              { icon: Brain, label: "AI-Powered Mentoring" },
              { icon: Code2, label: "Live Code Editor" },
              { icon: Sparkles, label: "Interactive Roadmap" },
            ].map((pill) => (
              <div
                key={pill.label}
                className="flex items-center gap-2 px-4 py-2 rounded-full glass-card-sm text-sm text-[var(--text-secondary)]"
              >
                <pill.icon className="w-4 h-4 text-[var(--accent-blue)]" />
                {pill.label}
              </div>
            ))}
          </motion.div>
        </div>

        {/* ====== PROJECT CARDS ====== */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 pb-20">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center gap-3 mb-6"
          >
            <Sparkles className="w-5 h-5 text-[var(--accent-purple)]" />
            <h2 className="text-xl font-bold">Choose a Project to Build</h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
            {allProjects.map((project, index) => {
              const IconComp = ICON_MAP[project.icon] || Workflow;
              return (
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 + index * 0.05 }}
                  whileHover={{ y: -4, scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => onSelectProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      onSelectProject(project);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className={`glass-card p-6 text-left group cursor-pointer transition-all duration-300 hover:border-[var(--accent-blue)]/40 ${
                    project.isCustom ? "border-[var(--accent-purple)]/20 shadow-[var(--accent-purple)]/5 shadow-xl" : ""
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${project.gradient} flex items-center justify-center shadow-lg`}
                    >
                      <IconComp className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex items-center gap-2">
                      {project.isCustom && (
                        <span className="text-[10px] bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">
                          AI Generated
                        </span>
                      )}
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          project.difficulty === "Beginner"
                            ? "phase-setup"
                            : project.difficulty === "Intermediate"
                            ? "phase-build"
                            : "phase-deploy"
                        }`}
                      >
                        {project.difficulty}
                      </span>
                      {project.isCustom && (
                        <button
                          onClick={(e) => handleProjectDelete(e, project.id)}
                          className="p-1.5 rounded-lg hover:bg-red-400/10 text-[var(--text-muted)] hover:text-red-400 transition-all opacity-0 group-hover:opacity-100"
                          title="Delete Project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>


                  <h3 className="text-lg font-bold mb-2 group-hover:text-[var(--accent-blue)] transition-colors">
                    {project.shortTitle}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] mb-4 line-clamp-2">
                    {project.description}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-xs px-2 py-0.5 rounded-md bg-[var(--bg-tertiary)] text-[var(--text-muted)] border border-[var(--border-primary)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <ArrowRight className="w-5 h-5 text-[var(--text-muted)] group-hover:text-[var(--accent-blue)] group-hover:translate-x-1 transition-all" />
                  </div>

                  <div className="mt-4 pt-3 border-t border-[var(--border-primary)] flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span>{project.roadmap.length} steps</span>
                    <span>·</span>
                    <span>
                      ~
                      {Math.round(
                        project.roadmap.reduce(
                          (sum, s) => sum + s.estimatedMinutes,
                          0
                        ) / 60
                      )}
                      h estimated
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* ====== ADD CUSTOM PROJECT CARD ====== */}
          <motion.button
            onClick={() => setIsModalOpen(true)}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            whileHover={{ y: -2 }}
            className="w-full glass-card p-6 flex items-center justify-center gap-3 cursor-pointer group transition-all duration-300 hover:border-[var(--accent-purple)]/40 border-dashed"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] flex items-center justify-center group-hover:border-[var(--accent-purple)]/40 transition-colors">
              <Plus className="w-5 h-5 text-[var(--text-muted)] group-hover:text-[var(--accent-purple)] transition-colors" />
            </div>
            <div className="text-left">
              <span className="text-sm font-semibold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                Add Custom Project
              </span>
              <p className="text-xs text-[var(--text-muted)]">
                Describe your own project idea and the AI will generate a roadmap
              </p>
            </div>
          </motion.button>
        </div>

        <CustomProjectModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onProjectGenerated={handleProjectGenerated}
        />
      </div>
    </>
  );
}
