import Link from "next/link";

export default function DashboardNotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-muted-foreground">
        This page doesn&apos;t exist or hasn&apos;t been built yet.
      </p>
      <Link
        href="/dashboard"
        className="text-primary underline hover:no-underline"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}

