import { useEffect, useState } from 'react';
import { getUrl, remove, uploadData } from 'aws-amplify/storage';

const urlCache = new Map<string, { url: string; expires: number }>();

/** Signed S3 URL for a private file. Signed URLs support range requests, so video seeks stream. */
export async function signedUrl(path: string, seconds = 3600): Promise<string> {
  const hit = urlCache.get(path);
  if (hit && hit.expires > Date.now() + 60_000) return hit.url;
  const { url } = await getUrl({ path, options: { expiresIn: seconds } });
  urlCache.set(path, { url: url.toString(), expires: Date.now() + seconds * 1000 });
  return url.toString();
}

export function useSignedUrl(path: string | null | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let alive = true;
    setUrl(undefined);
    if (path) signedUrl(path).then((u) => alive && setUrl(u)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [path]);
  return url;
}

const safeName = (name: string) => name.replace(/[^\w.-]+/g, '_').slice(-120);

/** Upload a file under a folder. Large videos use multipart upload automatically. */
export async function uploadFile(
  folder: 'movies' | 'posters',
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const path = `${folder}/${crypto.randomUUID()}-${safeName(file.name)}`;
  const task = uploadData({
    path,
    data: file,
    options: {
      contentType: file.type || undefined,
      onProgress: ({ transferredBytes, totalBytes }) => {
        if (totalBytes && onProgress) onProgress(Math.round((transferredBytes / totalBytes) * 100));
      },
    },
  });
  await task.result;
  return path;
}

export async function removeFile(path: string | null | undefined) {
  if (!path) return;
  urlCache.delete(path);
  try {
    await remove({ path });
  } catch {
    /* already gone */
  }
}
