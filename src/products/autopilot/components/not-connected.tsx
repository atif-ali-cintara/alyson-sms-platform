import * as React from "react";
import { toast } from "sonner";
import { AlertTriangle, PlugZap } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/products/autopilot/lib/utils";

/**
 * Notify the user that an action would call a backend that has not been
 * wired up yet. Used everywhere a button would otherwise fake success.
 */
export function notifyNotConnected(integration?: string) {
  toast("Not connected yet", {
    description: integration
      ? `${integration} is not wired to a real backend yet. Connect it from API settings to enable this action.`
      : "This action is not wired to a real backend yet.",
    icon: <PlugZap className="h-4 w-4 text-warning" />,
  });
}

export interface NotConnectedButtonProps extends ButtonProps {
  /** Name of the integration that would be called, e.g. "Klaviyo". */
  integration?: string;
}

/**
 * Drop-in replacement for `<Button>` that triggers a "Not connected yet"
 * toast instead of running a real handler. Used for every action that
 * would otherwise produce fake success behavior.
 */
export const NotConnectedButton = React.forwardRef<HTMLButtonElement, NotConnectedButtonProps>(
  ({ integration, onClick, type = "button", ...props }, ref) => {
    return (
      <Button
        ref={ref}
        type={type}
        onClick={(e) => {
          notifyNotConnected(integration);
          onClick?.(e);
        }}
        {...props}
      />
    );
  },
);
NotConnectedButton.displayName = "NotConnectedButton";

/**
 * Inline empty-state panel shown where fake stats / fake success messages
 * used to live. Makes it explicit that real data will appear once the
 * integration is connected.
 */
export function NotConnectedNotice({
  title = "Not connected yet",
  description,
  className,
}: {
  title?: string;
  description: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-md border border-warning/20 bg-warning/10 p-4 text-sm flex items-start gap-2",
        className,
      )}
    >
      <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
      <div>
        <div className="font-semibold text-warning">{title}</div>
        <p className="text-foreground mt-1">{description}</p>
      </div>
    </div>
  );
}
