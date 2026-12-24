import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ButtonVariant } from "@/lib/types";

interface ShowMoreLinkProps {
  href: string;
  label: string;
}

export function ShowMoreLink({ href, label }: ShowMoreLinkProps) {
  return (
    <div className="flex justify-center pt-2">
      <Button variant={ButtonVariant.OUTLINE} asChild>
        <Link href={href} scroll={false}>
          {label}
        </Link>
      </Button>
    </div>
  );
}
