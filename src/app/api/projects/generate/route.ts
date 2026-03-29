import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

const SYSTEM_PROMPT = `
You are an expert Data Science and Cloud Architecture Consultant. Your task is to generate a comprehensive, end-to-end project roadmap based on a user's project idea.

OUTPUT FORMAT:
Return ONLY a valid JSON object following this TypeScript interface:

interface RoadmapStep {
  id: string; // unique string (e.g. "step-1")
  title: string;
  description: string;
  phase: "setup" | "build" | "integrate" | "deploy";
  estimatedMinutes: number;
}

interface Project {
  id: string; // generated unique slug
  title: string; // full, professional title
  shortTitle: string; // concise title for UI
  description: string; // 1-2 sentence overview
  tags: string[]; // 3-4 technology tags (e.g. Python, AWS, Scikit-learn)
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  icon: string; // Lucide icon name (e.g. Flask, Database, Zap, Activity)
  gradient: string; // Tailwind gradient classes (e.g. "from-blue-500 to-cyan-500")
  roadmap: RoadmapStep[];
}

RULES:
1. Generate 8 to 10 logical steps.
2. Sequence steps: Setup (environment/data) -> Build (core logic/model) -> Integrate (API/BI/Database) -> Deploy (Cloud/Production).
3. DIFFICULTY: Assess the project's complexity (e.g., Simple regression = Beginner, LLM fine-tuning = Advanced, ETL Pipelines = Intermediate).
4. CLOUD DEPLOYMENT: If the "includeCloud" flag is true, ensure the final 2-3 steps cover cloud-specific deployment (e.g., Docker to AWS ECS, Lambda, or Streamlit Cloud).
5. Ensure the description is encouraging and professional.
6. Icons must be valid Lucide-react icon names.
7. Gradients should be modern and vibrant.
`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { idea, includeCloud } = body;

    const userPrompt = `
Generate a project roadmap for this idea: "${idea}"
Include Cloud Deployment steps: ${includeCloud ? "YES" : "NO"}
    `;

    // BYOK Logic:
    // 1. Check x-user-api-key header (from localStorage/current session)
    let userApiKey = req.headers.get("x-user-api-key") || "";

    // 2. If not in header, check Supabase profile
    if (!userApiKey) {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("gemini_api_key")
          .eq("id", user.id)
          .single();
        if (profile?.gemini_api_key) {
          userApiKey = profile.gemini_api_key;
        }
      }
    }

    const activeApiKey = userApiKey || GEMINI_API_KEY;

    if (!activeApiKey) {
      return NextResponse.json(
        { error: "No API key found. Please check your settings or .env file." },
        { status: 401 }
      );
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${activeApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: SYSTEM_PROMPT + "\n\n" + userPrompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      return NextResponse.json(
        { error: `Gemini API Error: ${response.status}`, details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!rawText) {
      throw new Error("No response generated");
    }

    // Parse the JSON. AI Studio might return it as a string.
    const projectData = JSON.parse(rawText);
    
    // Add a marker that it's a custom project
    projectData.isCustom = true;

    return NextResponse.json(projectData);
  } catch (error: any) {
    console.error("Roadmap Generation Error:", error);
    return NextResponse.json(
      { error: "Failed to generate roadmap. Please try again or simplify your prompt.", details: error.message },
      { status: 500 }
    );
  }
}
