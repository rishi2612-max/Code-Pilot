"use client";

export const dynamic = "force-dynamic";

import { useState } from "react";
import LandingScreen from "@/components/LandingScreen";
import WorkspaceScreen from "@/components/WorkspaceScreen";
import { Project } from "@/data/projects";

export type TutorMode = "mentor" | "guide";

export default function Home() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [tutorMode, setTutorMode] = useState<TutorMode>("guide");

  if (!selectedProject) {
    return (
      <LandingScreen
        onSelectProject={(project) => setSelectedProject(project)}
      />
    );
  }

  return (
    <WorkspaceScreen
      project={selectedProject}
      tutorMode={tutorMode}
      onModeChange={setTutorMode}
      onBack={() => setSelectedProject(null)}
    />
  );
}
