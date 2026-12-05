/**
 * Build an Unsplash image URL from a photo id (the part after `photo-` in an
 * images.unsplash.com URL). The query string must match `images.remotePatterns`
 * in next.config.ts; next/image then resizes from this 2000px source.
 * Never hand-write Unsplash URLs: different params get a 400 from the optimizer.
 */
export function unsplash(photoId: string) {
  return `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=2000&q=80`;
}
