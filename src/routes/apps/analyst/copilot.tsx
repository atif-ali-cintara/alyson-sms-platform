import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/products/analyst/components/page-header";
import { Card } from "@/products/analyst/components/card";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { api } from "@/products/analyst/lib/api";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/apps/analyst/copilot")({ component: CopilotPage });

const prompts = [
  "Why did this campaign underperform?",
  "Which phone number should I use?",
  "Is this campaign compliant?",
  "Which platform should I use?",
  "Which campaigns are losing money?",
  "Which campaigns have the highest STOP risk?",
  "What should I do today?",
];

type Msg = { role: "user" | "ai"; text: string; metrics?: { label: string; value: string; tone?: string }[] };

const initialMessages: Msg[] = [
  {
    role: "ai",
    text: "Good morning. Ask me about campaigns, phone numbers, compliance, or what to prioritize today.",
    metrics: [],
  },
];

function CopilotPage() {
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    setLoading(true);
    try {
      const res = await api.copilotChat(text);
      setMessages((m) => [...m, { role: "ai", text: res.text, metrics: res.metrics }]);
    } catch {
      toast.error("Copilot request failed");
      setMessages((m) => [...m, { role: "ai", text: "Sorry, I could not reach the server. Make sure the API is running." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader title="AI Copilot" subtitle="Ask anything about your campaigns. Cited metrics, recommended actions, and explanations." />
      <div className="px-6 pb-10 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-3">
        <Card className="flex flex-col">
          <div className="flex-1 p-5 space-y-4 max-h-[60vh] overflow-y-auto">
            {messages.map((m, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className={`h-8 w-8 rounded-md flex items-center justify-center shrink-0 ${m.role === "ai" ? "bg-primary/10 text-primary" : "bg-muted text-foreground"}`}>
                  {m.role === "ai" ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{m.role === "ai" ? "Alyson AI" : "You"}</div>
                  <div className="text-sm text-foreground/90 mt-1 leading-relaxed">{m.text}</div>
                  {m.metrics && m.metrics.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {m.metrics.map((x, j) => (
                        <div key={j} className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{x.label}</div>
                          <div className={`text-sm font-semibold tabular-nums ${x.tone === "good" ? "text-success" : x.tone === "bad" ? "text-destructive" : ""}`}>{x.value}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && <div className="text-xs text-muted-foreground pl-11">Thinking…</div>}
          </div>
          <div className="border-t border-border p-3 flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void send(input)}
              placeholder="Ask about a campaign, phone number, creative, or metric…"
              className="flex-1 h-9 px-3 text-sm rounded-md border border-input bg-card outline-none focus:ring-2 focus:ring-ring"
            />
            <CtaButton variant="primary" onClick={() => void send(input)} disabled={loading}><Send className="h-3.5 w-3.5" />Send</CtaButton>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm font-semibold mb-3"><Sparkles className="h-4 w-4 text-primary" /> Suggested</div>
          <div className="flex flex-col gap-2">
            {prompts.map((p) => (
              <button key={p} onClick={() => void send(p)} className="text-left text-xs px-3 py-2 rounded-md border border-border bg-card hover:bg-accent transition-colors">{p}</button>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
