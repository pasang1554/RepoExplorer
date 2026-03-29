import { Bot, Loader2, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";

interface TypingIndicatorProps {
  processType?: "ingest" | "query";
}

const querySteps = [
  "Understanding query intent...",
  "Querying ChromaDB vector store...",
  "Extracting relevant code snippets...",
  "Synthesizing context with Gemini...",
  "Finalizing response..."
];

const ingestSteps = [
  "Cloning repository...",
  "Parsing code architecture...",
  "Generating syntax embeddings...",
  "Indexing into ChromaDB...",
  "Finalizing repository context..."
];

export function TypingIndicator({ processType = "query" }: TypingIndicatorProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const steps = processType === "ingest" ? ingestSteps : querySteps;

  useEffect(() => {
    // Variable timing for a realistic feel
    const intervals = processType === "ingest" 
      ? [1500, 3500, 5500, 7500] 
      : [800, 1500, 2500, 4000];
      
    const timers = intervals.map((time, i) => 
      setTimeout(() => setCurrentStep(i + 1), time)
    );
    return () => timers.forEach(clearTimeout);
  }, [processType]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="flex gap-3 my-2"
    >
      <div className="flex h-8 w-8 shrink-0 items-start mt-1 justify-center rounded-lg bg-primary/10 text-primary">
        <Bot className="h-4 w-4 mt-2" />
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm min-w-[280px]">
        {steps.map((step, index) => {
          if (index > currentStep) return null;
          const isCurrent = index === currentStep;
          
          return (
            <motion.div 
              key={step}
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              className={`flex items-center gap-2 ${isCurrent ? 'text-foreground' : 'text-muted-foreground'}`}
            >
              {isCurrent ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
              )}
              <span className="font-mono text-xs">{step}</span>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
