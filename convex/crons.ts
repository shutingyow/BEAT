import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "purge-30-day-audit-events",
  { hourUTC: 3, minuteUTC: 0 },
  internal.audit.purgeOldAuditEvents,
  { retentionDays: 30 },
);

crons.daily(
  "purge-expired-dashboard-links",
  { hourUTC: 4, minuteUTC: 0 },
  internal.dashboardLinks.purgeExpired,
  {},
);

export default crons;
