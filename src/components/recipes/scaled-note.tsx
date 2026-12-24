interface ScaledNoteProps {
  original: number;
  servings: number;
}

export function ScaledNote({ original, servings }: ScaledNoteProps) {
  return (
    <p
      role="note"
      className="rounded-control bg-background px-4 py-3 text-meta"
    >
      <span className="font-extrabold">
        Scaled from {original} to {servings} servings.
      </span>{" "}
      Amounts are simply multiplied, so check seasoning, pan size and cooking
      times. Amounts in the method aren't scaled.
    </p>
  );
}
