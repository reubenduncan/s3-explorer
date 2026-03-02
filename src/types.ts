export interface Bucket {
  name: string;
  creationDate: string;
  region: string;
}

export interface FolderNode {
  type: "folder";
  key: string;
  name: string;
}

export interface FileNode {
  type: "file";
  key: string;
  name: string;
  size: number;
  lastModified: string;
  etag: string;
  storageClass: string;
}

export type TreeNode = FolderNode | FileNode;

export interface ObjectDetail {
  key: string;
  bucket: string;
  region: string;
  contentType?: string;
  contentLength?: number;
  lastModified?: string;
  etag?: string;
  storageClass?: string;
  versionId?: string;
  metadata?: Record<string, string>;
  serverSideEncryption?: string;
  acl?: {
    owner?: { DisplayName?: string; ID?: string };
    grants?: Array<{
      Grantee?: {
        Type?: string;
        DisplayName?: string;
        ID?: string;
        URI?: string;
      };
      Permission?: string;
    }>;
  } | null;
}

export interface BucketDetail {
  bucket: string;
  region: string;
  acl?: {
    owner?: { DisplayName?: string; ID?: string };
    grants?: Array<{
      Grantee?: {
        Type?: string;
        DisplayName?: string;
        ID?: string;
        URI?: string;
      };
      Permission?: string;
    }>;
  } | null;
  policy?: Record<string, unknown> | null;
  versioning?: { status?: string; mfaDelete?: string } | null;
  encryption?: {
    Rules?: Array<{
      ApplyServerSideEncryptionByDefault?: {
        SSEAlgorithm?: string;
        KMSMasterKeyID?: string;
      };
    }>;
  } | null;
}

export type Selection =
  | { kind: "bucket"; name: string; region: string }
  | { kind: "object"; bucket: string; key: string; region: string };
