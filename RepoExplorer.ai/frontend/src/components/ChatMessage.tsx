import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { Bot, User, FileCode2, Copy, Check, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import type { ChatMessage as ChatMessageType } from "@/lib/types";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useRepo } from "@/contexts/RepoContext";
import { getFileContent } from "@/lib/api";

export function ChatMessage({ 
  message, 
  onAskFile 
}: { 
  message: ChatMessageType;
  onAskFile?: (content: string) => void;
}) {
  const isUser = message.role === "user";
  const { repoId } = useRepo();
  const [openFile, setOpenFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const handleFileClick = async (file: string) => {
    if (!repoId) return;
    setOpenFile(file);
    setIsLoading(true);
    try {
      const data = await getFileContent(repoId, file);
      setFileContent(data.content);
    } catch (e) {
      setFileContent("// Failed to load file content.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleExplainCurrentFile = () => {
    if (openFile && onAskFile) {
      onAskFile(`Can you explain the file ${openFile} in detail? What are its main responsibilities and how does it interact with the rest of the project?`);
      setOpenFile(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          isUser ? "bg-secondary text-foreground" : "bg-primary/10 text-primary"
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      <div
        className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-card border border-border text-card-foreground"
        }`}
      >
        {isUser ? (
          <p>{message.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none dark:prose-invert prose-pre:p-0 prose-pre:bg-transparent">
            <ReactMarkdown
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || "");
                  const codeString = String(children).replace(/\n$/, "");

                  if (match) {
                    return (
                      <CodeBlock language={match[1]} code={codeString} />
                    );
                  }
                  return (
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-primary" {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        {message.sourceFiles && message.sourceFiles.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
            {message.sourceFiles.map((file) => (
              <button
                type="button"
                key={file}
                onClick={() => handleFileClick(file)}
                className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground hover:bg-primary/20 hover:text-primary transition-colors cursor-pointer"
              >
                <FileCode2 className="h-3 w-3" />
                {file}
              </button>
            ))}
          </div>
        )}
      </div>

      <Sheet open={!!openFile} onOpenChange={(open) => !open && setOpenFile(null)}>
        <SheetContent className="w-[90vw] sm:max-w-[800px] overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2">
              <FileCode2 className="h-5 w-5 text-primary" />
              {openFile}
            </SheetTitle>
            {onAskFile && (
              <button
                type="button"
                onClick={handleExplainCurrentFile}
                className="mt-2 flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-primary transition-all hover:bg-primary/20"
              >
                <Sparkles className="h-3 w-3" />
                Explain this file
              </button>
            )}
          </SheetHeader>
          {isLoading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <CodeBlock language={openFile?.split('.').pop() || 'text'} code={fileContent} />
          )}
        </SheetContent>
      </Sheet>
    </motion.div>
  );
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group relative my-2 overflow-hidden rounded-lg border border-border">
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-1.5">
        <span className="font-mono text-xs text-muted-foreground">{language}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto bg-slate-950 p-4 text-xs text-slate-100">
        <code className={`language-${language}`}>{code}</code>
      </pre>
    </div>
  );
}
