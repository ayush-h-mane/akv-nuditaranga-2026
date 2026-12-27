export const initialEvents = [];

export const isReelContestEvent = (eventOrId) => {
  if (!eventOrId) return false;
  if (typeof eventOrId === "object") {
    const id = (eventOrId.id || "").toLowerCase();
    const title = (eventOrId.title_en || "").toLowerCase();
    return id === "akv-nt-reel" || id.includes("reel") || title.includes("reel");
  }
  const str = String(eventOrId).toLowerCase();
  return str === "akv-nt-reel" || str.includes("reel");
};
