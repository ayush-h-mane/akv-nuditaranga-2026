import React from "react";

export const GalleryCardSkeleton = () => (
  <div className="rounded-3xl overflow-hidden border border-stone-200 bg-white shadow-sm animate-pulse">
    <div className="aspect-[4/3] w-full bg-stone-200" />
    <div className="p-4 space-y-2">
      <div className="h-4 bg-stone-200 rounded w-3/4" />
      <div className="h-3 bg-stone-100 rounded w-1/2" />
    </div>
  </div>
);

export const GallerySlideshowSkeleton = () => (
  <div className="rounded-3xl overflow-hidden border border-stone-200 bg-stone-200 animate-pulse aspect-[16/9] max-h-[460px] w-full" />
);

export const PageSkeleton = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 animate-pulse">
    <div className="h-8 bg-stone-200 rounded-xl w-64 mx-auto" />
    <div className="h-4 bg-stone-100 rounded w-96 max-w-full mx-auto" />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
      <GalleryCardSkeleton />
      <GalleryCardSkeleton />
      <GalleryCardSkeleton />
    </div>
  </div>
);
