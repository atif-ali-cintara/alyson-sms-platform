import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/products/compliance/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Send, User } from "lucide-react";

export const Route = createFileRoute("/apps/compliance/copilot")({
  head: () => ({ meta: [{ title: "AI Copilot — Alyson Compliance" }] }),
  component: Copilot,
});

const suggestions = [
  "Why is Pinecrest Holdings not ready?",
  "Which company should we use for SMS?",
  "Which company should we use for AI calling?",
  "Which landing page issues are blocking us?",
  "What consent language should we use for Summit Loans?",
  "Which vendor is most likely to approve Northwind Solar?",
  "What documents are missing for BrightHome?",
  "Generate a vendor-ready explanation for Coastal Wellness.",
  "What should we fix first?",
];

const canned: Record<string, string> = {
  "Why is Pinecrest Holdings not ready?":
    "Pinecrest Holdings (co_004) scores 38/100. Blockers:\n• EIN status: Pending\n• Email domain is gmail.com — fails vendor identity proof\n• No lease or utility bill on file\n• Coworking address is not commercial-verifiable\n• Brand 'Pinecrest Solar' has no DBA filing or trademark\n\nFix order: (1) verify EIN, (2) move to a domain email, (3) upload lease + utility, (4) file DBA, (5) re-run vendor readiness.",
  "Which company should we use for SMS?":
    "Top SMS picks ranked by SMS readiness:\n1. Coastal Wellness — 95\n2. Northwind Solar (Northwind Energy LLC) — 93\n3. Harbor Insurance — 91\n4. Acme Motors — 90\n\nUse Coastal Wellness for healthcare-compliant flows. Northwind is the safest general-purpose option.",
  "Which company should we use for AI calling?":
    "Top AI Calling picks: Coastal Wellness (93), Harbor Insurance (89), Acme Motors (86). Both Vapi and Retell readiness are green for these companies.",
  "Which landing page issues are blocking us?":
    "Critical: pinecrestsolar.io/signup (no Privacy/Terms, brand mismatch) and quantumtutors.xyz/signup (no HTTPS, suspicious TLD). Warnings on summitloans.com/apply (DBA disclosure missing) and greenleaflawn.co/quote (no Privacy Policy).",
  "What consent language should we use for Summit Loans?":
    "Recommended copy:\n\n'Optional: I agree to receive automated text messages from Summit Loans (a DBA of Summit Financial Group LLC). Msg frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help.'",
  "Which vendor is most likely to approve Northwind Solar?":
    "Twilio: 94% likelihood (all toll-free verification fields present). Bandwidth: 88%. Telnyx: 82%. Recommend Twilio first.",
  "What documents are missing for BrightHome?":
    "BrightHome Roofing has document score 70. Missing/expiring:\n• Lease — expires 2026-06-15 (Expiring Soon)\n• Trademark for 'BrightHome' DBA — Pending\n• Utility bill is current.",
  "Generate a vendor-ready explanation for Coastal Wellness.":
    "Coastal Health Services PC (DBA Coastal Wellness) is a verified PC operating since 2017 from a commercial San Diego address. EIN verified. Trademark registered. HIPAA attestation on file. Domain coastalwellness.health is 8 years old with full SPF/DKIM/DMARC. SMS and AI calling readiness 95+. Recommended for premium vendor tier.",
  "What should we fix first?":
    "Highest-impact fixes ordered by readiness lift:\n1. Pinecrest: switch to domain email (+18 compliance points)\n2. Quantum Tutors: replace .xyz domain (+22 technical points)\n3. Summit Loans: upload DBA evidence (unblocks Bandwidth)\n4. BrightHome: renew lease before 2026-06-15\n5. ApexHIIT: file DBA",
};

function Copilot() {
  const [messages, setMessages] = useState<{ role: "user" | "ai"; text: string }[]>([
    { role: "ai", text: "Hi — I'm the Alyson Compliance Copilot. Ask me about company readiness, vendor approval, landing page QA, or consent language." },
  ]);
  const [input, setInput] = useState("");

  const send = (q: string) => {
    if (!q.trim()) return;
    const reply = canned[q] ?? `Analyzing "${q}". Based on the current portfolio, the safest next step is to prioritize companies scoring 85+ for outbound channels, address any Critical issues, and resolve documents flagged Expiring Soon.`;
    setMessages((m) => [...m, { role: "user", text: q }, { role: "ai", text: reply }]);
    setInput("");
  };

  return (
    <div>
      <PageHeader title="AI Copilot" description="Direct, analytical answers about company readiness, vendor approval, and outbound-channel safety." />
      <div className="grid gap-4 p-6 lg:grid-cols-[1fr_280px]">
        <Card className="flex h-[calc(100vh-200px)] flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2 ${m.role === "user" ? "justify-end" : ""}`}>
                {m.role === "ai" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Sparkles className="h-4 w-4" />
                  </div>
                )}
                <div className={`max-w-[80%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                  {m.text}
                </div>
                {m.role === "user" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="border-t border-border p-3">
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
              <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about a company, vendor, or landing page…" />
              <Button type="submit" size="icon"><Send className="h-4 w-4" /></Button>
            </form>
          </div>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-3">
            <div className="text-xs font-semibold uppercase text-muted-foreground">Suggested questions</div>
            {suggestions.map((s) => (
              <button key={s} onClick={() => send(s)} className="block w-full rounded-md border border-border px-3 py-2 text-left text-xs hover:bg-muted/50">
                {s}
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
