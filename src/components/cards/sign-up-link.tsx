"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { ButtonVariant } from "@/lib/types";
import { copyText } from "@/lib/utils/copy-text";

const COPIED_MS = 2000;

export function SignUpLink() {
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLink(`${window.location.origin}/auth/sign-up`);
  }, []);

  const copy = async () => {
    if (await copyText(link)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_MS);
    } else {
      toast.error("Couldn't copy. Select the link and copy it instead.");
    }
  };

  return (
    <Panel title="Add someone to the house" subheading>
      <p className="mb-4 max-w-[60ch] text-muted-foreground">
        Send them this link to make their own account. Anyone who can open it
        can join.
      </p>
      <div className="flex items-center gap-2 rounded-control bg-muted py-1.5 pr-1.5 pl-4">
        <code className="min-w-0 flex-1 text-meta break-all">{link}</code>
        <Button
          type="button"
          size="sm"
          variant={ButtonVariant.GHOST}
          onClick={copy}
          disabled={!link}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
    </Panel>
  );
}
