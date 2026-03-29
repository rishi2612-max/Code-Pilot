import { NextResponse } from "next/server";
import { exec } from "child_process";
import fs from "fs";
import path from "path";
import { promisify } from "util";

const execPromise = promisify(exec);

// Cloud Piston Instances for Vercel/Production
const PISTON_INSTANCES = [
  "https://emkc.org/api/v2/piston/execute",
  "https://piston.engineer/api/v2/execute",
  "https://piston.pencillabs.dev/api/v2/execute",
  "https://piston.shendidari.my.id/api/v2/execute",
];


const LANGUAGE_MAP: Record<string, { name: string, version: string, ext: string }> = {
  python: { name: "python", version: "3.10.0", ext: "py" },
  javascript: { name: "node-js", version: "18.15.0", ext: "js" },
  typescript: { name: "typescript", version: "5.0.3", ext: "ts" },
};

async function runLocal(code: string, language: string) {
  const TEMP_DIR = path.join(process.cwd(), "tmp_runner");
  if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });

  const ext = LANGUAGE_MAP[language]?.ext || "txt";
  const filename = `runner_${Date.now()}.${ext}`;
  const filePath = path.join(TEMP_DIR, filename);

  try {
    await fs.promises.writeFile(filePath, code);
    let command = "";
    if (language === "python") command = `python "${filePath}"`;
    else if (language === "javascript") command = `node "${filePath}"`;
    else if (language === "typescript") command = `npx ts-node "${filePath}"`;
    else throw new Error(`Language ${language} not supported locally.`);

    const { stdout, stderr } = await execPromise(command, { timeout: 10000 });
    return { stdout, stderr, code: 0 };
  } catch (error: any) {
    return { 
      stdout: error.stdout || "", 
      stderr: error.stderr || error.message, 
      code: error.code || 1 
    };
  } finally {
    if (fs.existsSync(filePath)) await fs.promises.unlink(filePath);
  }
}

async function runCloud(code: string, language: string) {
  const pistonLang = LANGUAGE_MAP[language] || LANGUAGE_MAP.python;
  let lastError = null;
  let hasResolvedAny = false;

  for (const url of PISTON_INSTANCES) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json", 
          "User-Agent": "CodePilot-Tutor/1.2" 
        },
        body: JSON.stringify({
          language: pistonLang.name,
          version: pistonLang.version,
          files: [{ name: "main", content: code }],
        }),
        signal: AbortSignal.timeout(6000),
      });

      hasResolvedAny = true; // At least one server responded

      if (response.ok) return (await response.json()).run;
      lastError = `Server [${new URL(url).hostname}] error: ${response.status} ${response.statusText}`;
    } catch (e: any) {
      lastError = e.message;
    }
  }

  // Diagnostic for network blocks
  if (!hasResolvedAny && lastError?.includes("fetch failed")) {
    throw new Error("Network Blocked: Your internet provider or firewall is blocking the code execution servers. Please check your DNS or try a different network.");
  }

  throw new Error(lastError || "All code execution instances are currently unavailable.");
}


export async function POST(req: Request) {
  try {
    const { code, language } = await req.json();
    const isDevelopment = process.env.NODE_ENV === "development";

    let result;
    if (isDevelopment) {
      // Use local machine resources (Fast + Reliable for you)
      result = await runLocal(code, language);
    } else {
      // Use Cloud Runtimes (Required for Vercel)
      result = await runCloud(code, language);
    }

    return NextResponse.json({ run: result });
  } catch (error: any) {
    console.error("Execution engine error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
