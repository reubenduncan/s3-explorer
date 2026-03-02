import { useEffect, useState } from "react";
import { Loader2, Database, File, Shield, Key, Lock, Tag, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { formatBytes, formatDate } from "@/lib/utils";
import { getObjectDetail, getBucketDetail } from "@/api";
import type { ObjectDetail, BucketDetail, Selection } from "@/types";

function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
      <Icon className="h-4 w-4 text-muted-foreground" />
      {title}
    </div>
  );
}

function Row({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex min-h-[2rem] items-start gap-4 py-1.5">
      <span className="w-40 shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className={cn("flex-1 text-xs break-all", mono && "font-mono")}>
        {value ?? <span className="text-muted-foreground">—</span>}
      </span>
    </div>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return <div className="space-y-0.5">{children}</div>;
}

// ── Object Detail ────────────────────────────────────────────────────────────

function ObjectDetailView({ bucket, objectKey, region }: { bucket: string; objectKey: string; region: string }) {
  const [data, setData] = useState<ObjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!objectKey) return;
    setData(null);
    setLoading(true);
    setError(null);
    getObjectDetail(bucket, objectKey, region)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [bucket, objectKey, region]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading object details…
      </div>
    );
  }

  if (error) {
    return <div className="p-4 text-sm text-destructive">{error}</div>;
  }

  if (!data) return null;

  const filename = objectKey.split("/").filter(Boolean).pop() ?? objectKey;

  return (
    <div className="space-y-6 p-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="rounded-lg border bg-muted p-2">
          <File className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">{filename}</h2>
          <p className="truncate text-xs text-muted-foreground font-mono">{objectKey}</p>
        </div>
      </div>

      <Separator />

      {/* General */}
      <div className="space-y-2">
        <SectionHeader icon={Info} title="General" />
        <Section>
          <Row label="Bucket" value={bucket} />
          <Row label="Region" value={region} />
          <Row label="Size" value={formatBytes(data.contentLength)} />
          <Row label="Content Type" value={data.contentType} mono />
          <Row label="Last Modified" value={formatDate(data.lastModified)} />
          <Row label="ETag" value={data.etag} mono />
          <Row
            label="Storage Class"
            value={
              data.storageClass ? (
                <Badge variant="secondary">{data.storageClass}</Badge>
              ) : undefined
            }
          />
          {data.versionId && <Row label="Version ID" value={data.versionId} mono />}
        </Section>
      </div>

      <Separator />

      {/* Encryption */}
      <div className="space-y-2">
        <SectionHeader icon={Lock} title="Encryption" />
        <Section>
          <Row
            label="Server-Side Encryption"
            value={
              data.serverSideEncryption ? (
                <Badge variant="outline">{data.serverSideEncryption}</Badge>
              ) : (
                <span className="text-muted-foreground text-xs">None</span>
              )
            }
          />
        </Section>
      </div>

      {/* Metadata */}
      {data.metadata && Object.keys(data.metadata).length > 0 && (
        <>
          <Separator />
          <div className="space-y-2">
            <SectionHeader icon={Tag} title="User Metadata" />
            <Section>
              {Object.entries(data.metadata).map(([k, v]) => (
                <Row key={k} label={k} value={v} mono />
              ))}
            </Section>
          </div>
        </>
      )}

      {/* ACL */}
      {data.acl && (
        <>
          <Separator />
          <div className="space-y-2">
            <SectionHeader icon={Shield} title="Access Control (ACL)" />
            <Section>
              {data.acl.owner && (
                <Row label="Owner" value={data.acl.owner.DisplayName ?? data.acl.owner.ID} />
              )}
            </Section>
            {data.acl.grants && data.acl.grants.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-md border">
                <table className="w-full text-xs">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Grantee</th>
                      <th className="px-3 py-2 text-left font-medium">Type</th>
                      <th className="px-3 py-2 text-left font-medium">Permission</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.acl.grants.map((grant, i) => (
                      <tr key={i} className="hover:bg-muted/50">
                        <td className="px-3 py-2 font-mono break-all">
                          {grant.Grantee?.DisplayName ??
                            grant.Grantee?.ID ??
                            grant.Grantee?.URI ??
                            "—"}
                        </td>
                        <td className="px-3 py-2">{grant.Grantee?.Type ?? "—"}</td>
                        <td className="px-3 py-2">
                          <Badge variant="outline">{grant.Permission ?? "—"}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Bucket Detail ────────────────────────────────────────────────────────────

function BucketDetailView({ name, region }: { name: string; region: string }) {
  const [data, setData] = useState<BucketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setLoading(true);
    setError(null);
    getBucketDetail(name, region)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [name, region]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading bucket details…
      </div>
    );
  }

  if (error) {
    return <div className="p-4 text-sm text-destructive">{error}</div>;
  }

  if (!data) return null;

  return (
    <div className="space-y-6 p-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="rounded-lg border bg-muted p-2">
          <Database className="h-5 w-5 text-amber-500" />
        </div>
        <div>
          <h2 className="text-base font-semibold">{name}</h2>
          <p className="text-xs text-muted-foreground">S3 Bucket · {region}</p>
        </div>
      </div>

      <Separator />

      {/* General */}
      <div className="space-y-2">
        <SectionHeader icon={Info} title="General" />
        <Section>
          <Row label="Bucket Name" value={name} mono />
          <Row label="Region" value={region} />
          <Row
            label="Versioning"
            value={
              data.versioning?.status ? (
                <Badge variant={data.versioning.status === "Enabled" ? "default" : "secondary"}>
                  {data.versioning.status}
                </Badge>
              ) : (
                <Badge variant="secondary">Disabled</Badge>
              )
            }
          />
          {data.versioning?.mfaDelete && (
            <Row label="MFA Delete" value={<Badge variant="outline">{data.versioning.mfaDelete}</Badge>} />
          )}
        </Section>
      </div>

      <Separator />

      {/* Encryption */}
      <div className="space-y-2">
        <SectionHeader icon={Lock} title="Default Encryption" />
        <Section>
          {data.encryption?.Rules && data.encryption.Rules.length > 0 ? (
            data.encryption.Rules.map((rule, i) => (
              <div key={i}>
                <Row
                  label="Algorithm"
                  value={
                    <Badge variant="outline">
                      {rule.ApplyServerSideEncryptionByDefault?.SSEAlgorithm ?? "—"}
                    </Badge>
                  }
                />
                {rule.ApplyServerSideEncryptionByDefault?.KMSMasterKeyID && (
                  <Row
                    label="KMS Key ID"
                    value={rule.ApplyServerSideEncryptionByDefault.KMSMasterKeyID}
                    mono
                  />
                )}
              </div>
            ))
          ) : (
            <Row label="Encryption" value={<span className="text-muted-foreground text-xs">Not configured</span>} />
          )}
        </Section>
      </div>

      {/* ACL */}
      {data.acl && (
        <>
          <Separator />
          <div className="space-y-2">
            <SectionHeader icon={Shield} title="Access Control (ACL)" />
            <Section>
              {data.acl.owner && (
                <Row label="Owner" value={data.acl.owner.DisplayName ?? data.acl.owner.ID} />
              )}
            </Section>
            {data.acl.grants && data.acl.grants.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-md border">
                <table className="w-full text-xs">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Grantee</th>
                      <th className="px-3 py-2 text-left font-medium">Type</th>
                      <th className="px-3 py-2 text-left font-medium">Permission</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.acl.grants.map((grant, i) => (
                      <tr key={i} className="hover:bg-muted/50">
                        <td className="px-3 py-2 font-mono break-all">
                          {grant.Grantee?.DisplayName ??
                            grant.Grantee?.ID ??
                            grant.Grantee?.URI ??
                            "—"}
                        </td>
                        <td className="px-3 py-2">{grant.Grantee?.Type ?? "—"}</td>
                        <td className="px-3 py-2">
                          <Badge variant="outline">{grant.Permission ?? "—"}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Bucket Policy */}
      {data.policy && (
        <>
          <Separator />
          <div className="space-y-2">
            <SectionHeader icon={Key} title="Bucket Policy" />
            <pre className="overflow-auto rounded-md border bg-muted p-3 text-xs font-mono leading-relaxed">
              {JSON.stringify(data.policy, null, 2)}
            </pre>
          </div>
        </>
      )}
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────

interface DetailPaneProps {
  selection: Selection | null;
}

export function DetailPane({ selection }: DetailPaneProps) {
  if (!selection) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
        <Database className="h-12 w-12 opacity-20" />
        <div>
          <p className="text-sm font-medium">Nothing selected</p>
          <p className="text-xs">Click a bucket or file in the tree to see its details.</p>
        </div>
      </div>
    );
  }

  if (selection.kind === "bucket") {
    return <BucketDetailView name={selection.name} region={selection.region} />;
  }

  return (
    <ObjectDetailView
      key={selection.key}
      bucket={selection.bucket}
      objectKey={selection.key}
      region={selection.region}
    />
  );
}
