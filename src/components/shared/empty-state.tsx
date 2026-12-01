"use client";

export function EmptyState({
  title,
  description,
  icon = "📭",
}: {
  title: string;
  description?: string;
  icon?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="text-4xl mb-4">{icon}</div>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {description && (
        <p className="text-muted-foreground mt-2 max-w-md mx-auto">{description}</p>
      )}
    </div>
  );
}