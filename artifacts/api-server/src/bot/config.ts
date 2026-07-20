export const BOT_CONFIG = {
  guildId: process.env.GUILD_ID ?? "",
  noroleIds: {
    "1d": process.env.NOROLE_1D_ID ?? "",
    "2d": process.env.NOROLE_2D_ID ?? "",
    "3d": process.env.NOROLE_3D_ID ?? "",
  },
  durations: {
    "1d": 24 * 60 * 60 * 1000,
    "2d": 2 * 24 * 60 * 60 * 1000,
    "3d": 3 * 24 * 60 * 60 * 1000,
  },
  labels: {
    "1d": "1 Day",
    "2d": "2 Days",
    "3d": "3 Days",
  },
} as const;

export type DurationType = keyof typeof BOT_CONFIG.durations;
