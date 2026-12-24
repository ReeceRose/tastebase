interface LoadErrorProps {
  message: string;
}

export function LoadError({ message }: LoadErrorProps) {
  return (
    <p role="alert" className="text-destructive">
      {message}
    </p>
  );
}
