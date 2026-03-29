import { Star, GitFork, Clock, Code2, FileText, Loader2, Download, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { RepoInfo } from "@/lib/types";
import { useRepo } from "@/contexts/RepoContext";
import { useState, useEffect } from "react";
import { generateDocs, getVibeCheck } from "@/lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import ReactMarkdown from "react-markdown";

function formatNumber(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toString();
}

export function RepoOverview({ repo }: { repo: RepoInfo }) {
  const { repoId } = useRepo();
  const [isGenerating, setIsGenerating] = useState(false);
  const [docsContent, setDocsContent] = useState<string | null>(null);
  
  const [vibe, setVibe] = useState<{score: string, vibe: string} | null>(null);
  const [isVibeLoading, setIsVibeLoading] = useState(false);

  useEffect(() => {
    if (!repoId) return;
    const fetchVibe = async () => {
      setIsVibeLoading(true);
      try {
        const data = await getVibeCheck(repoId);
        setVibe(data);
      } catch (e) {
        setVibe({ score: "?", vibe: "Could not assess." });
      } finally {
        setIsVibeLoading(false);
      }
    };
    fetchVibe();
  }, [repoId]);

  const handleGenerate = async () => {
    if (!repoId) return;
    setIsGenerating(true);
    setDocsContent(null);
    try {
      const result = await generateDocs(repoId);
      setDocsContent(result.markdown || "# Error generating docs");
    } catch (e) {
      setDocsContent("# Error\nFailed to generate documentation. Check your API key or try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadMarkdown = () => {
    if (!docsContent) return;
    const blob = new Blob([docsContent], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${repo.name}-README.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-border bg-card overflow-hidden"
      >
        <div className="p-5">
          <div className="mb-4">
            <h2 className="font-mono text-sm font-semibold text-foreground">{repo.fullName}</h2>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{repo.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-5">
            <Stat icon={<Code2 className="h-3.5 w-3.5" />} label="Language" value={repo.language} />
            <Stat icon={<Star className="h-3.5 w-3.5" />} label="Stars" value={formatNumber(repo.stars)} />
            <Stat icon={<GitFork className="h-3.5 w-3.5" />} label="Forks" value={formatNumber(repo.forks)} />
            <Stat
              icon={<Clock className="h-3.5 w-3.5" />}
              label="Updated"
              value={new Date(repo.updatedAt).toLocaleDateString()}
            />
          </div>

          <AnimatePresence>
            {isVibeLoading ? (
              <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="rounded-lg bg-surface/50 border border-border p-3 flex items-center gap-3">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <p className="text-xs text-muted-foreground animate-pulse">Running AI Vibe Check...</p>
              </motion.div>
            ) : vibe ? (
              <motion.div initial={{opacity:0, height:0}} animate={{opacity:1, height:'auto'}} className="rounded-lg bg-gradient-to-br from-primary/10 to-transparent border border-primary/20 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-primary">
                    <Sparkles className="h-4 w-4" />
                    <span className="text-xs font-bold tracking-widest uppercase">Code Vibe Check</span>
                  </div>
                  <span className="text-xl font-black bg-gradient-to-br from-primary to-primary/50 text-transparent bg-clip-text drop-shadow-sm leading-none">{vibe.score}</span>
                </div>
                <p className="text-xs text-foreground/80 leading-relaxed italic border-l-2 border-primary/30 pl-2">"{vibe.vibe}"</p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <div className="border-t border-border bg-muted/30 p-3">
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary/10 text-primary py-2 text-xs font-semibold hover:bg-primary/20 transition-colors disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {isGenerating ? "Analyzing architecture..." : "Generate Project Docs"}
          </button>
        </div>
      </motion.div>

      <Dialog open={!!docsContent} onOpenChange={(open) => !open && setDocsContent(null)}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-2 shrink-0 flex flex-row items-center justify-between border-b border-border">
            <div>
              <DialogTitle className="flex items-center gap-2 mb-1">
                <FileText className="h-5 w-5 text-primary" />
                Auto-Generated Project Documentation
              </DialogTitle>
              <DialogDescription>
                High-quality markdown README synthesized from the codebase by Gemini 2.5 Flash.
              </DialogDescription>
            </div>
            <button
              onClick={downloadMarkdown}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Download className="h-4 w-4" />
              Download .md
            </button>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 prose prose-sm max-w-none dark:prose-invert">
            <ReactMarkdown>{docsContent || ""}</ReactMarkdown>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-surface p-2.5">
      <div className="text-primary">{icon}</div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="text-xs font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}
