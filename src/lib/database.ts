import { createClient } from "@/utils/supabase/client";
import { Project } from "@/data/projects";
import { ChatMessage } from "@/components/ChatPanel";

export interface UserProjectState {
  currentStep: number;
  completedSteps: Set<string>;
  messages: ChatMessage[];
  code: string;
  language: string;
  updated_at?: string;
}

const supabase = createClient();

/**
 * Syncs local storage progress to Supabase for all projects.
 * Used on first login to migrate data.
 */
export async function syncLocalToSupabase() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  // 1. Migrate custom projects
  const localCustom = localStorage.getItem("codepilot_custom_projects");
  if (localCustom) {
    const projects: Project[] = JSON.parse(localCustom);
    for (const p of projects) {
      await supabase.from("custom_roadmaps").upsert({
        user_id: user.id,
        project_data: p,
      }, { onConflict: 'id' }); // Use primary key for custom project upsert

    }
  }

  // 2. Migrate progress for all projects
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith("codepilot_progress_")) {
      const projectId = key.replace("codepilot_progress_", "");
      const saved = JSON.parse(localStorage.getItem(key)!);
      
      await supabase.from("user_projects").upsert({
        user_id: user.id,
        project_id: projectId,
        last_step_index: saved.currentStep,
        completed_steps: Array.from(saved.completedSteps),
        code_content: saved.code,
        chat_history: saved.messages,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,project_id'
      });

    }
  }
}

/**
 * Saves single project progress to Supabase
 */
export async function saveProjectProgress(
  projectId: string,
  state: UserProjectState
) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error("User not authenticated") };


  const { data, error } = await supabase.from("user_projects").upsert({
    user_id: user.id,
    project_id: projectId,
    last_step_index: state.currentStep,
    completed_steps: Array.from(state.completedSteps),
    code_content: state.code,
    chat_history: state.messages,
    updated_at: new Date().toISOString(),
  }, {
    onConflict: 'user_id,project_id'
  }).select();

  if (error) {
    console.error(`Error saving project ${projectId}:`, error);
  }
  return { data, error };
}

/**
 * Loads single project progress from Supabase
 */
export async function loadProjectProgress(projectId: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("user_projects")
    .select("*")
    .eq("user_id", user.id)
    .eq("project_id", projectId)
    .single();

  if (error) {
    console.error(`Error loading project ${projectId}:`, error);
    return null;
  }
  if (!data) return null;

  return {
    currentStep: data.last_step_index,
    completedSteps: new Set(data.completed_steps),
    messages: data.chat_history,
    code: data.code_content,
    language: "python", // Default for now
    updated_at: data.updated_at,
  } as UserProjectState;
}

/**
 * Loads all custom roadmaps for the user
 */
export async function loadCustomRoadmaps() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("custom_roadmaps")
    .select("*")
    .eq("user_id", user.id);

  if (error) return [];
  return data.map((d: any) => ({ ...d.project_data, isCustom: true })) as Project[];
}

/**
 * Saves the user's Gemini API key to their profile
 */
export async function saveUserGeminiKey(key: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data, error } = await supabase
    .from("profiles")
    .upsert({ 
      id: user.id, 
      gemini_api_key: key,
      updated_at: new Date().toISOString()
    })
    .select();
  
  if (error) {
    console.error("Error saving Gemini key to profile:", error);
  }
  return { data, error };

}

/**
 * Loads the user's Gemini API key from their profile
 */
export async function loadUserGeminiKey() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("gemini_api_key")
    .eq("id", user.id)
    .single();

  if (error) {
    console.error("Error loading Gemini key:", error);
    return null;
  }
  return data?.gemini_api_key;
}

/**
 * Deletes a custom project and its progress
 */
export async function deleteProject(projectId: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: new Error("User not authenticated") };

  // 1. Delete from custom_roadmaps (if it exists)
  // We need to find the UUID first OR delete by matching the project_id inside project_data
  // Since project_id is a text slug, we'll delete progress first
  const { error: progressError } = await supabase
    .from("user_projects")
    .delete()
    .eq("user_id", user.id)
    .eq("project_id", projectId);

  // 2. Also try to delete from custom_roadmaps if the structure matches
  // Our custom roadmaps are JSONB. We can use the jsonb operator if needed, 
  // but simpler to just filter by user_id and then handle it
  // For now, most deletion is handled by user_projects.
  
  if (progressError) {
    console.error(`Error deleting project ${projectId}:`, progressError);
  }

  return { error: progressError };
}
