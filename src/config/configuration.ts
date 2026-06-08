export default () => ({
  port: parseInt(process.env.PORT || "3000", 10),
  database: {
    url: process.env.DATABASE_URL,
  },
  cloudinary: {
    name: process.env.Cloudinary_Name_1,
    apiKey: process.env.Cloudinary_API_Key_1,
    apiSecret: process.env.Cloudinary_API_Secret_1,
  },
  shopify: {
    shopDomain: process.env.SHOPIFY_SHOP_DOMAIN,
    accessToken: process.env.SHOPIFY_ACCESS_TOKEN,
    clientId: process.env.SHOPIFY_CLIENT_ID,
    clientSecret: process.env.SHOPIFY_CLIENT_SECRET,
    apiVersion: process.env.SHOPIFY_API_VERSION || "2026-01",
    webhookSecret: process.env.SHOPIFY_WEBHOOK_SECRET,
  },
  teeinblue: {
    apiKey: process.env.TEEINBLUE_API_KEY,
    detailConcurrency: parseInt(
      process.env.TEEINBLUE_DETAIL_CONCURRENCY || "3",
      10,
    ),
  },
  sync: {
    cronEnabled: process.env.SYNC_CRON_ENABLED !== "false",
    shopifyBackupMinutes: parseInt(
      process.env.SHOPIFY_BACKUP_SYNC_MINUTES || "45",
      10,
    ),
    teeinblueMinutes: parseInt(process.env.TEEINBLUE_SYNC_MINUTES || "10", 10),
  },
  dashboard: {
    refreshDays: parseInt(process.env.DASHBOARD_REFRESH_DAYS || "30", 10),
  },
  app: {
    baseUrl: process.env.APP_BASE_URL,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
  },
  trello: {
    apiKey: process.env.TRELLO_API_KEY,
    token: process.env.TRELLO_TOKEN,
  },
  msGraph: {
    directoryId: process.env.MS_GRAPH_DIRECTORY_ID,
    clientId: process.env.MS_GRAPH_CLIENT_ID,
    clientSecret: process.env.MS_GRAPH_CLIENT_SECRET,
    teamId: process.env.MS_GRAPH_TEAM_ID,
  },
  cloudinary: {
    cloudName: process.env.Cloudinary_Name_1,
    apiKey: process.env.Cloudinary_API_Key_1,
    apiSecret: process.env.Cloudinary_API_Secret_1,
  },
});
