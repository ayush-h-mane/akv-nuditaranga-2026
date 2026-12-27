export function optimizePublicSupabaseImageUrl(src) {
  if (typeof src !== "string" || !src) {
    return src;
  }
  // Return public Supabase Storage URLs directly; /render/image/public/ requires Supabase Pro
  // and fails on Free Tier. Backend already optimizes uploads to WebP.
  return src;
}
