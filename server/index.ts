import express from "express";
import cors from "cors";
import {
  S3Client,
  ListBucketsCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
  GetBucketAclCommand,
  GetBucketLocationCommand,
  GetBucketPolicyCommand,
  GetBucketVersioningCommand,
  GetBucketEncryptionCommand,
  GetObjectAclCommand,
} from "@aws-sdk/client-s3";

const app = express();
app.use(cors());
app.use(express.json());

function getS3Client(region = "eu-north-1") {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const sessionToken = process.env.AWS_SESSION_TOKEN;

  if (!accessKeyId || !secretAccessKey) {
    throw new Error(
      "AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY environment variables must be set"
    );
  }

  return new S3Client({
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
      ...(sessionToken ? { sessionToken } : {}),
    },
  });
}

// List all buckets
app.get("/api/buckets", async (_req, res) => {
  try {
    const s3 = getS3Client();
    const { Buckets } = await s3.send(new ListBucketsCommand({}));

    const buckets = await Promise.all(
      (Buckets ?? []).map(async (bucket) => {
        let region = "us-east-1";
        try {
          const locResult = await s3.send(
            new GetBucketLocationCommand({ Bucket: bucket.Name! })
          );
          region = locResult.LocationConstraint ?? "us-east-1";
        } catch {
          // ignore — use default
        }
        return { name: bucket.Name, creationDate: bucket.CreationDate, region };
      })
    );

    res.json({ buckets });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// List objects inside a bucket (with optional prefix for folder navigation)
app.get("/api/buckets/:bucket/objects", async (req, res) => {
  const { bucket } = req.params;
  const prefix = (req.query.prefix as string) ?? "";
  const region = (req.query.region as string) ?? "us-east-1";

  try {
    const s3 = getS3Client(region);
    const result = await s3.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        Delimiter: "/",
        MaxKeys: 1000,
      })
    );

    const folders = (result.CommonPrefixes ?? []).map((cp) => ({
      type: "folder" as const,
      key: cp.Prefix!,
      name: cp.Prefix!.slice(prefix.length).replace(/\/$/, ""),
    }));

    const files = (result.Contents ?? [])
      .filter((obj) => obj.Key !== prefix) // skip the "folder" object itself
      .map((obj) => ({
        type: "file" as const,
        key: obj.Key!,
        name: obj.Key!.slice(prefix.length),
        size: obj.Size,
        lastModified: obj.LastModified,
        etag: obj.ETag,
        storageClass: obj.StorageClass,
      }));

    res.json({
      folders,
      files,
      isTruncated: result.IsTruncated,
      continuationToken: result.NextContinuationToken,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// Get detailed metadata for a specific object
app.get("/api/buckets/:bucket/object", async (req, res) => {
  const { bucket } = req.params;
  const key = req.query.key as string;
  const region = (req.query.region as string) ?? "us-east-1";

  if (!key) {
    res.status(400).json({ error: "key query param required" });
    return;
  }

  try {
    const s3 = getS3Client(region);

    const [headResult, aclResult] = await Promise.allSettled([
      s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key })),
      s3.send(new GetObjectAclCommand({ Bucket: bucket, Key: key })),
    ]);

    const head =
      headResult.status === "fulfilled" ? headResult.value : null;
    const acl =
      aclResult.status === "fulfilled" ? aclResult.value : null;

    res.json({
      key,
      bucket,
      region,
      contentType: head?.ContentType,
      contentLength: head?.ContentLength,
      lastModified: head?.LastModified,
      etag: head?.ETag,
      storageClass: head?.StorageClass,
      versionId: head?.VersionId,
      metadata: head?.Metadata,
      serverSideEncryption: head?.ServerSideEncryption,
      acl: acl
        ? {
            owner: acl.Owner,
            grants: acl.Grants,
          }
        : null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// Get bucket-level details
app.get("/api/buckets/:bucket/details", async (req, res) => {
  const { bucket } = req.params;
  const region = (req.query.region as string) ?? "us-east-1";

  try {
    const s3 = getS3Client(region);

    const [aclResult, policyResult, versioningResult, encryptionResult] =
      await Promise.allSettled([
        s3.send(new GetBucketAclCommand({ Bucket: bucket })),
        s3.send(new GetBucketPolicyCommand({ Bucket: bucket })),
        s3.send(new GetBucketVersioningCommand({ Bucket: bucket })),
        s3.send(new GetBucketEncryptionCommand({ Bucket: bucket })),
      ]);

    const acl =
      aclResult.status === "fulfilled" ? aclResult.value : null;
    const policy =
      policyResult.status === "fulfilled"
        ? JSON.parse(policyResult.value.Policy ?? "{}")
        : null;
    const versioning =
      versioningResult.status === "fulfilled"
        ? versioningResult.value
        : null;
    const encryption =
      encryptionResult.status === "fulfilled"
        ? encryptionResult.value
        : null;

    res.json({
      bucket,
      region,
      acl: acl
        ? { owner: acl.Owner, grants: acl.Grants }
        : null,
      policy,
      versioning: versioning
        ? { status: versioning.Status, mfaDelete: versioning.MFADelete }
        : null,
      encryption: encryption?.ServerSideEncryptionConfiguration ?? null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => {
  console.log(`S3 Explorer API running on http://localhost:${PORT}`);
  if (!process.env.AWS_ACCESS_KEY_ID) {
    console.warn(
      "Warning: AWS_ACCESS_KEY_ID not set. Set AWS credentials in environment variables."
    );
  }
});
