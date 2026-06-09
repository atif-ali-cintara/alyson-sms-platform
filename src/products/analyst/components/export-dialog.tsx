import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CtaButton } from "@/products/analyst/components/cta-button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Download, FileText, FileJson } from "lucide-react";

export type ExportFormat = "csv" | "json" | "pdf";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  onExport: (format: ExportFormat) => Promise<void>;
};

export function ExportDialog({ open, onOpenChange, title = "Export data", description, onExport }: Props) {
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      await onExport(format);
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description ?? "Choose how you want to export this report. The file will download to your device."}
          </DialogDescription>
        </DialogHeader>
        <RadioGroup value={format} onValueChange={(v) => setFormat(v as ExportFormat)} className="gap-3 py-2">
          <div className="flex items-center space-x-3 rounded-md border border-border p-3 hover:bg-accent/40">
            <RadioGroupItem value="csv" id="csv" />
            <Label htmlFor="csv" className="flex-1 cursor-pointer font-normal">
              <span className="font-medium flex items-center gap-2"><Download className="h-4 w-4" /> CSV spreadsheet</span>
              <span className="text-xs text-muted-foreground block mt-0.5">Best for Excel, Google Sheets, and BI tools</span>
            </Label>
          </div>
          <div className="flex items-center space-x-3 rounded-md border border-border p-3 hover:bg-accent/40">
            <RadioGroupItem value="json" id="json" />
            <Label htmlFor="json" className="flex-1 cursor-pointer font-normal">
              <span className="font-medium flex items-center gap-2"><FileJson className="h-4 w-4" /> JSON</span>
              <span className="text-xs text-muted-foreground block mt-0.5">Structured data for APIs and pipelines</span>
            </Label>
          </div>
          <div className="flex items-center space-x-3 rounded-md border border-border p-3 hover:bg-accent/40">
            <RadioGroupItem value="pdf" id="pdf" />
            <Label htmlFor="pdf" className="flex-1 cursor-pointer font-normal">
              <span className="font-medium flex items-center gap-2"><FileText className="h-4 w-4" /> PDF summary</span>
              <span className="text-xs text-muted-foreground block mt-0.5">Executive summary for sharing</span>
            </Label>
          </div>
        </RadioGroup>
        <DialogFooter>
          <CtaButton variant="secondary" type="button" onClick={() => onOpenChange(false)}>Cancel</CtaButton>
          <CtaButton variant="primary" type="button" onClick={() => void handleExport()} disabled={loading}>
            {loading ? "Exporting…" : "Export"}
          </CtaButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
