import { useEffect, useState } from "react";
import { Database, RefreshCw } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { FileTree } from "@/components/FileTree";
import { DetailPane } from "@/components/DetailPane";
import { listBuckets } from "@/api";
import type { Bucket, Selection } from "@/types";

export default function App() {
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);

  const fetchBuckets = () => {
    setLoading(true);
    setError(null);
    listBuckets()
      .then(setBuckets)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBuckets();
  }, []);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Top bar */}
      <header className="flex h-12 shrink-0 items-center gap-3 border-b px-4">
        <Database className="h-5 w-5 text-amber-500" />
        <span className="text-sm font-semibold">S3 Explorer</span>
        <div className="ml-auto">
          <button
            onClick={fetchBuckets}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        {/* Left panel — file tree */}
        <aside className="flex w-64 shrink-0 flex-col border-r">
          <div className="flex h-9 items-center px-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Buckets
            </span>
          </div>
          <Separator />
          <ScrollArea className="flex-1">
            <FileTree
              buckets={buckets}
              loading={loading}
              error={error}
              selection={selection}
              onSelect={setSelection}
            />
          </ScrollArea>
        </aside>

        {/* Right panel — detail */}
        <main className="flex min-w-0 flex-1 flex-col">
          <ScrollArea className="h-full">
            <DetailPane selection={selection} />
          </ScrollArea>
        </main>
      </div>
    </div>
  );
}
