"use client";

import { Play, Trash2 } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EditorVideoTileData {
  key: string;
  src: string;
  thumbnail: string | null;
  isEmbed: boolean;
  badge: string | null;
  gone: boolean;
  name: string;
  remove: () => void;
}

interface EditorVideoTileProps {
  tile: EditorVideoTileData;
  number: number;
  onWatch: () => void;
  children: ReactNode;
}

const tileButton =
  "grid size-9 place-items-center rounded-full bg-white/90 text-ink-fixed outline-none hover:bg-white focus-visible:ring-[3px] focus-visible:ring-ring";

export function EditorVideoTile({
  tile,
  number,
  onWatch,
  children,
}: EditorVideoTileProps) {
  return (
    <li className="space-y-2">
      <div className="relative aspect-video overflow-hidden rounded-control bg-muted">
        {tile.isEmbed ? (
          tile.thumbnail && (
            <Image
              src={tile.thumbnail}
              alt=""
              fill
              sizes="320px"
              className={cn(
                "object-cover",
                tile.gone && "opacity-40 grayscale",
              )}
              unoptimized
            />
          )
        ) : (
          <video
            src={`${tile.src}#t=0.1`}
            muted
            playsInline
            preload="metadata"
            className="size-full object-cover"
          />
        )}
        {tile.badge && (
          <span
            className={cn(
              "absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-caption tabular",
              tile.gone
                ? "bg-destructive text-destructive-foreground"
                : "bg-white/90 text-ink-fixed",
            )}
          >
            {tile.badge}
          </span>
        )}
        <div className="absolute right-2 bottom-2 flex gap-1.5">
          {!tile.gone && (
            <button
              type="button"
              className={tileButton}
              onClick={onWatch}
              aria-label={`Watch video ${number}`}
            >
              <Play className="size-4" />
            </button>
          )}
          <button
            type="button"
            className={tileButton}
            onClick={tile.remove}
            aria-label={`Delete video ${number}`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      {children}
    </li>
  );
}
