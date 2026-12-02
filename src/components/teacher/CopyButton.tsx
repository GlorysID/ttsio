"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/Button";

/** Copies `text` to the clipboard and shows "Tersalin" for a moment. */
export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (e.g. non-HTTPS): the password stays visible to copy by hand.
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={copy}
      leftIcon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
    >
      {copied ? "Tersalin" : "Salin"}
    </Button>
  );
}
