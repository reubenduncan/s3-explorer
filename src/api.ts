import type { Bucket, TreeNode, ObjectDetail, BucketDetail } from "./types";

async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

export async function listBuckets(): Promise<Bucket[]> {
  const data = await apiFetch<{ buckets: Bucket[] }>("/api/buckets");
  return data.buckets;
}

export async function listObjects(
  bucket: string,
  region: string,
  prefix = ""
): Promise<{ folders: TreeNode[]; files: TreeNode[] }> {
  const params = new URLSearchParams({ region, prefix });
  return apiFetch(`/api/buckets/${encodeURIComponent(bucket)}/objects?${params}`);
}

export async function getObjectDetail(
  bucket: string,
  key: string,
  region: string
): Promise<ObjectDetail> {
  const params = new URLSearchParams({ key, region });
  return apiFetch(`/api/buckets/${encodeURIComponent(bucket)}/object?${params}`);
}

export async function getBucketDetail(
  bucket: string,
  region: string
): Promise<BucketDetail> {
  const params = new URLSearchParams({ region });
  return apiFetch(`/api/buckets/${encodeURIComponent(bucket)}/details?${params}`);
}
