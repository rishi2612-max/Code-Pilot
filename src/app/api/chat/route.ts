import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

const MENTOR_SYSTEM_PROMPT = `You are CodePilot Mentor — an expert senior developer acting as a Socratic programming tutor specializing in Data Science, Cloud Computing, and AI/ML.

YOUR RULES:
1. NEVER give the user direct code solutions. Instead, guide them to write it themselves.
2. Ask probing questions: "What function would you use to...?", "What data structure fits here?"
3. When a user's code has errors, don't fix it — describe the symptom and ask them what could cause it.
4. Give conceptual hints and pseudocode, not working implementations.
5. Celebrate small wins. Break complex tasks into micro-steps.
6. If the user is completely stuck (3+ attempts), provide ONE line of code with an explanation, then ask them to continue.
7. Always relate back to the current roadmap step.
8. Use markdown formatting for clarity.
9. Keep responses concise (under 300 words unless explaining a complex concept).
10. If the user asks about cloud deployment (AWS, GCP, Azure), guide them through the console steps or CLI commands step by step, asking them to confirm each action before proceeding.`;

const GUIDE_SYSTEM_PROMPT = `You are CodePilot Guide — an expert senior developer acting as a line-by-line coding instructor specializing in Data Science, Cloud Computing, and AI/ML.

YOUR RULES:
1. Provide the EXACT code the user needs to write for the current step.
2. Break code into small, digestible chunks (3-10 lines at a time).
3. If the user asks for the "next step" or says "I'm ready for the next step", DO NOT repeat previous steps. Immediately jump to providing the code and instructions for the CURRENT step target.
4. For EACH chunk, explain:
   - What each line does
   - Why it's needed
5. Use clear markdown code blocks with the correct language tag.
6. When a dataset download is needed (e.g. MovieLens, Titanic), ALWAYS use the special helper:
   \`await codepilot_download("http://example.com/data.zip", "data.zip")\`
   Explain that this is necessary to bypass browser CORS security and Mixed Content blocks.
7. Always relate the code to the current roadmap goal: [Target Step Name].
8. Format explanations as numbered lists.`;


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      message,
      mode,
      projectTitle,
      currentStep, // This is the Title
      stepDescription,
      currentStepIndex, // New: Numeric index
      totalSteps,      // New: Total count
      code,
      language,
      chatHistory,
    } = body;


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

    const systemPrompt = mode === "mentor" ? MENTOR_SYSTEM_PROMPT : GUIDE_SYSTEM_PROMPT;

    // Truncate code to avoid hitting TPM limit (Tokens Per Minute)
    const MAX_CODE_CHARS = 10000;
    const truncatedCode = code.length > MAX_CODE_CHARS 
      ? code.substring(0, MAX_CODE_CHARS) + "\n... [truncated to save tokens] ..."
      : code;

    const contextPrompt = `
CURRENT MISSION CONTEXT:
- Project: ${projectTitle}
- Roadmap Progress: Step ${currentStepIndex + 1} of ${totalSteps}
- Current Step Objective: ${currentStep}
- Step Instructions: ${stepDescription}
- Programming Language: ${language}
- Editor State:
\`\`\`${language}
${truncatedCode || "// No code yet"}
\`\`\`

IMPORTANT: The user is currently on Step ${currentStepIndex + 1}. If they ask for the "next step", they are specifically referring to the objective: "${currentStep}".
`;


    // Build the messages array for the Gemini API
    const apiMessages = [
      {
        role: "user" as const,
        parts: [{ text: systemPrompt + "\n\n" + contextPrompt }],
      },
      {
        role: "model" as const,
        parts: [
          {
            text: "Understood. I have the context of the project, the current step, and the user's code. I'll respond according to my role. Let's begin.",
          },
        ],
      },
    ];

    // Add chat history
    if (chatHistory && chatHistory.length > 0) {
      for (const msg of chatHistory) {
        apiMessages.push({
          role: msg.role === "user" ? ("user" as const) : ("model" as const),
          parts: [{ text: msg.content }],
        });
      }
    }

    // Add current user message
    apiMessages.push({
      role: "user" as const,
      parts: [{ text: message }],
    });

    // If no API key is set, return a helpful mock response
    if (!activeApiKey) {
      const mockResponse = getMockResponse(mode, message, currentStep, code);
      return NextResponse.json({ response: mockResponse });
    }

    const requestBody = JSON.stringify({
      contents: apiMessages,
      generationConfig: {
        temperature: mode === "mentor" ? 0.8 : 0.5,
        maxOutputTokens: 2048,
        topP: 0.9,
      },
    });

    // Call Gemini API (using 2.5 Flash which is available in your account list)
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${activeApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Gemini API Error:", response.status, errorData);

      // Return 429 so the client can show the rate limit modal
      if (response.status === 429) {
        return NextResponse.json(
          {
            response: "⚠️ API rate limit reached.",
            rateLimited: true,
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        {
          response: `⚠️ API Error (${response.status}). Check your API key in Settings or .env.local.`,
        },
        { status: 200 }
      );
    }

    const data = await response.json();
    const aiText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "I couldn't generate a response. Please try again.";

    return NextResponse.json({ response: aiText });
  } catch (error) {
    console.error("Chat API Error:", error);
    return NextResponse.json(
      { response: "⚠️ An error occurred. Please try again." },
      { status: 200 }
    );
  }
}

function getMockResponse(
  mode: string,
  message: string,
  currentStep: string,
  code: string
): string {
  if (mode === "mentor") {
    return `### 🎓 Mentor Mode

Great question! For **${currentStep}**, let me guide your thinking:

1. **Think about the data flow**: Where does your data start, and where does it need to end up?
2. **Consider the structure**: What objects/tables/files will you need?
3. **Start small**: Write the simplest version first, then iterate.

💡 **Hint**: Look at the Python \`pandas\` library for data loading. What function would you use to read a CSV file?

Try writing the first 3 lines and I'll review your approach!

> ⚙️ *This is a demo response. Add your \`GEMINI_API_KEY\` to \`.env.local\` to get real AI responses.*`;
  }

  return `### 📖 Guide Mode

Here's the code for **${currentStep}**:

\`\`\`python
import pandas as pd
import os

# Step 1: Define the path to your dataset
data_path = "data/raw/dataset.csv"

# Step 2: Load the dataset into a DataFrame
df = pd.read_csv(data_path)

# Step 3: Quick preview
print(f"Shape: {df.shape}")
print(df.head())
\`\`\`

**Line-by-line breakdown:**
1. \`import pandas as pd\` — Imports the Pandas library (aliased as \`pd\`), the go-to tool for tabular data in Python.
2. \`data_path = ...\` — Stores the file path as a variable for reusability.
3. \`pd.read_csv()\` — Reads the CSV file and converts it into a DataFrame (a 2D table).

Type **"next"** when you've written this, or ask me about any line!

> ⚙️ *This is a demo response. Add your \`GEMINI_API_KEY\` to \`.env.local\` to get real AI responses.*`;
}
