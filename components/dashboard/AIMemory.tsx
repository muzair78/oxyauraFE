"use client";

import { useEffect, useState } from "react";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Brain, Check, Sparkles, Trash2 } from "lucide-react";

const AI_MEMORY_STORAGE_KEY = "oxyaura_ai_memory";

export default function AIMemory() {
  const [memory, setMemory] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(AI_MEMORY_STORAGE_KEY);
    if (stored !== null) {
      setMemory(stored);
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem(AI_MEMORY_STORAGE_KEY, memory.trim());
    setMemory(memory.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleClear = () => {
    setMemory("");
    localStorage.removeItem(AI_MEMORY_STORAGE_KEY);
    setSaved(false);
  };

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 bg-background/95 backdrop-blur-md sticky top-0 z-20">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="flex items-center gap-2">
            <Brain className="size-4 text-teal-600" />
            <h1 className="text-sm font-semibold">AI Memory</h1>
          </div>
        </header>

        <main className="flex flex-1 flex-col gap-6 p-4 md:p-6 bg-slate-50/50">
          <div className="max-w-3xl w-full mx-auto space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
              <div className="flex items-start gap-3">
                <div className="size-10 shrink-0 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600">
                  <Sparkles className="size-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base sm:text-lg font-bold text-slate-800">
                    About You for Aura AI
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    Share personal health context—such as your age, medical
                    conditions (e.g., diabetes, asthma, hypertension),
                    allergies, current medications, or health goals. You can
                    update this anytime.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="ai-memory-textarea"
                  className="block text-xs font-semibold text-slate-600"
                >
                  Your Personal Health Profile &amp; Context
                </label>
                <textarea
                  id="ai-memory-textarea"
                  value={memory}
                  onChange={(e) => {
                    setMemory(e.target.value);
                    if (saved) setSaved(false);
                  }}
                  placeholder="Example: I am 34 years old and a Type 2 diabetic patient managing my blood sugar with metformin and daily walks. I am allergic to penicillin and want help tracking my diet and sleep..."
                  rows={10}
                  className="min-h-[220px] sm:min-h-[280px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm sm:text-base text-slate-800 leading-relaxed placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15 transition-all"
                />
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Saved locally and editable anytime</span>
                  <span>{memory.length} characters</span>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!memory}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600 text-xs sm:text-sm font-semibold transition-all cursor-pointer w-full sm:w-auto"
                >
                  <Trash2 className="size-4" />
                  Clear Memory
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold transition-all active:scale-95 cursor-pointer w-full sm:w-auto"
                >
                  {saved ? (
                    <>
                      <Check className="size-4" />
                      Memory Saved
                    </>
                  ) : (
                    "Save Memory"
                  )}
                </button>
              </div>
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
