import { useState, useCallback } from "react";
import {
  ChevronRight,
  ChevronDown,
  Database,
  Folder,
  FolderOpen,
  File,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { listObjects } from "@/api";
import type { Bucket, TreeNode, Selection } from "@/types";

interface BucketNodeProps {
  bucket: Bucket;
  selection: Selection | null;
  onSelect: (s: Selection) => void;
}

function BucketNode({ bucket, selection, onSelect }: BucketNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<TreeNode[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSelected =
    selection?.kind === "bucket" && selection.name === bucket.name;

  const toggle = useCallback(async () => {
    if (!expanded && children === null) {
      setLoading(true);
      setError(null);
      try {
        const { folders, files } = await listObjects(bucket.name, bucket.region);
        setChildren([...folders, ...files]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    }
    setExpanded((v) => !v);
  }, [expanded, children, bucket]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect({ kind: "bucket", name: bucket.name, region: bucket.region });
    toggle();
  };

  return (
    <div>
      <button
        onClick={handleClick}
        className={cn(
          "flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-sm transition-colors hover:bg-accent",
          isSelected && "bg-accent font-medium"
        )}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
        ) : expanded ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        )}
        <Database className="h-4 w-4 shrink-0 text-amber-500" />
        <span className="truncate">{bucket.name}</span>
      </button>

      {error && (
        <div className="ml-7 flex items-center gap-1 py-1 text-xs text-destructive">
          <AlertCircle className="h-3 w-3" />
          {error}
        </div>
      )}

      {expanded && children && (
        <div className="ml-5">
          {children.length === 0 && (
            <p className="px-2 py-1 text-xs text-muted-foreground">Empty bucket</p>
          )}
          {children.map((node) =>
            node.type === "folder" ? (
              <FolderNode
                key={node.key}
                node={node}
                bucket={bucket}
                depth={1}
                selection={selection}
                onSelect={onSelect}
              />
            ) : (
              <FileNodeRow
                key={node.key}
                node={node}
                bucket={bucket}
                depth={1}
                selection={selection}
                onSelect={onSelect}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}

interface FolderNodeProps {
  node: TreeNode & { type: "folder" };
  bucket: Bucket;
  depth: number;
  selection: Selection | null;
  onSelect: (s: Selection) => void;
}

function FolderNode({ node, bucket, depth, selection, onSelect }: FolderNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<TreeNode[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = useCallback(async () => {
    if (!expanded && children === null) {
      setLoading(true);
      setError(null);
      try {
        const { folders, files } = await listObjects(
          bucket.name,
          bucket.region,
          node.key
        );
        setChildren([...folders, ...files]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    }
    setExpanded((v) => !v);
  }, [expanded, children, bucket, node.key]);

  return (
    <div>
      <button
        onClick={toggle}
        className="flex w-full items-center gap-1.5 rounded px-2 py-1 text-sm transition-colors hover:bg-accent"
        style={{ paddingLeft: `${depth * 8 + 8}px` }}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
        ) : expanded ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        )}
        {expanded ? (
          <FolderOpen className="h-4 w-4 shrink-0 text-blue-400" />
        ) : (
          <Folder className="h-4 w-4 shrink-0 text-blue-400" />
        )}
        <span className="truncate">{node.name}</span>
      </button>

      {error && (
        <div className="flex items-center gap-1 py-1 text-xs text-destructive" style={{ paddingLeft: `${depth * 8 + 16}px` }}>
          <AlertCircle className="h-3 w-3" />
          {error}
        </div>
      )}

      {expanded && children && (
        <div>
          {children.length === 0 && (
            <p className="py-1 text-xs text-muted-foreground" style={{ paddingLeft: `${(depth + 1) * 8 + 8}px` }}>
              Empty folder
            </p>
          )}
          {children.map((child) =>
            child.type === "folder" ? (
              <FolderNode
                key={child.key}
                node={child}
                bucket={bucket}
                depth={depth + 1}
                selection={selection}
                onSelect={onSelect}
              />
            ) : (
              <FileNodeRow
                key={child.key}
                node={child}
                bucket={bucket}
                depth={depth + 1}
                selection={selection}
                onSelect={onSelect}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}

interface FileNodeRowProps {
  node: TreeNode & { type: "file" };
  bucket: Bucket;
  depth: number;
  selection: Selection | null;
  onSelect: (s: Selection) => void;
}

function FileNodeRow({ node, bucket, depth, selection, onSelect }: FileNodeRowProps) {
  const isSelected =
    selection?.kind === "object" &&
    selection.bucket === bucket.name &&
    selection.key === node.key;

  return (
    <button
      onClick={() =>
        onSelect({ kind: "object", bucket: bucket.name, key: node.key, region: bucket.region })
      }
      className={cn(
        "flex w-full items-center gap-1.5 rounded px-2 py-1 text-sm transition-colors hover:bg-accent",
        isSelected && "bg-accent font-medium"
      )}
      style={{ paddingLeft: `${depth * 8 + 16}px` }}
    >
      <File className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{node.name}</span>
    </button>
  );
}

interface FileTreeProps {
  buckets: Bucket[];
  loading: boolean;
  error: string | null;
  selection: Selection | null;
  onSelect: (s: Selection) => void;
}

export function FileTree({ buckets, loading, error, selection, onSelect }: FileTreeProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading buckets…
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-destructive">
        <p className="font-medium">Error loading buckets</p>
        <p className="mt-1 text-xs">{error}</p>
      </div>
    );
  }

  if (buckets.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">No buckets found.</p>
    );
  }

  return (
    <div className="p-2">
      {buckets.map((bucket) => (
        <BucketNode
          key={bucket.name}
          bucket={bucket}
          selection={selection}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
