"use client";
import { createStore, del, get, set, clear } from "idb-keyval";
import { useEffect, useState } from "react";
import { newId } from "./store";

const db = typeof indexedDB === "undefined" ? undefined : createStore("misi-terakhir", "media");
const urls = new Map<string, Promise<string | null>>();

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function shrink(file: Blob, max: number, quality: number): Promise<Blob> {
  const img = await decode(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  if ("close" in img) img.close();
  return new Promise((ok, no) =>
    c.toBlob((b) => (b ? ok(b) : no(new Error("Could not process the photo"))), "image/jpeg", quality),
  );
}

/** Re-encoding makes the photo smaller and drops its location metadata. */
export async function savePhoto(file: Blob, id = newId()): Promise<string> {
  const full = await shrink(file, 1600, 0.82);
  await set(`p:${id}`, full, db);
  await set(`t:${id}`, await shrink(full, 480, 0.75), db);
  urls.delete(`p:${id}`);
  urls.delete(`t:${id}`);
  return id;
}

export async function saveVoice(blob: Blob, id = newId()): Promise<string> {
  await set(`v:${id}`, blob, db);
  urls.delete(`v:${id}`);
  return id;
}

export const readMedia = (kind: "p" | "t" | "v", id: string) => get<Blob>(`${kind}:${id}`, db);

export async function deleteMedia(id?: string) {
  if (!id) return;
  for (const k of ["p", "t", "v"]) {
    const key = `${k}:${id}`;
    const url = await urls.get(key);
    if (url) URL.revokeObjectURL(url);
    urls.delete(key);
    await del(key, db);
  }
}

export async function clearMedia() {
  urls.clear();
  await clear(db);
}

export function mediaUrl(kind: "p" | "t" | "v", id: string): Promise<string | null> {
  const key = `${kind}:${id}`;
  let hit = urls.get(key);
  if (!hit) {
    hit = readMedia(kind, id).then((b) => (b instanceof Blob ? URL.createObjectURL(b) : null), () => null);
    urls.set(key, hit);
  }
  return hit;
}

/** undefined while loading, null when the file is missing from this device. */
export function useMedia(kind: "p" | "t" | "v", id: string | undefined) {
  const [hit, setHit] = useState<{ id: string; url: string | null }>();
  useEffect(() => {
    if (!id) return;
    let live = true;
    mediaUrl(kind, id).then((url) => live && setHit({ id, url }));
    return () => { live = false; };
  }, [kind, id]);
  return id && hit?.id === id ? hit.url : undefined;
}
