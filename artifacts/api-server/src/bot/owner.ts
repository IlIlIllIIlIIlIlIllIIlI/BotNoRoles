/**
 * Returns true if the given userId is a bot owner.
 * Reads BOT_OWNER_IDS (comma-separated list of IDs).
 */
export function isOwner(userId: string): boolean {
  const raw = process.env.BOT_OWNER_IDS ?? "";
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .includes(userId);
}
