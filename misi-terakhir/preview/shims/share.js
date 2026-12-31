/** Same contract as src/lib/share.ts, through the preview host's save prompt. */
export async function shareFile(blob, name) {
  const downloads = await window.claude?.use?.("downloads");
  if (!downloads) return "cancelled";
  try {
    await downloads.save({ filename: name, data: blob });
    return "saved";
  } catch {
    return "cancelled";
  }
}
