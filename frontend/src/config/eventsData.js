export const initialEvents = [];

export const isReelContestEvent = (eventOrId) => {
  if (!eventOrId) return false;
  if (typeof eventOrId === "object") {
    const id = (eventOrId.id || "").toLowerCase();
    const title = (eventOrId.title_en || "").toLowerCase();
    return id === "akv-nt-11" || id.includes("reel") || title.includes("reel");
  }
  const str = String(eventOrId).toLowerCase();
  return str === "akv-nt-11" || str.includes("reel");
};
