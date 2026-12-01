import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";

export const store = mutation({
  args: {
    tokenId: v.string(),
    payloadJson: v.string(),
    expiresAt: v.number(),
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("dashboardLinks")
      .withIndex("by_token_id", (q) => q.eq("tokenId", args.tokenId))
      .unique();
    if (existing) {
      throw new Error("Dashboard token collision");
    }

    await ctx.db.insert("dashboardLinks", {
      tokenId: args.tokenId,
      payloadJson: args.payloadJson,
      expiresAt: args.expiresAt,
      createdAt: Date.now(),
    });
    return args.tokenId;
  },
});

export const getByTokenId = query({
  args: { tokenId: v.string() },
  returns: v.union(
    v.object({
      payloadJson: v.string(),
      expiresAt: v.number(),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("dashboardLinks")
      .withIndex("by_token_id", (q) => q.eq("tokenId", args.tokenId))
      .unique();
    if (!row || row.expiresAt <= Date.now()) {
      return null;
    }
    return {
      payloadJson: row.payloadJson,
      expiresAt: row.expiresAt,
    };
  },
});

export const purgeExpired = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const now = Date.now();
    const expired = await ctx.db
      .query("dashboardLinks")
      .withIndex("by_expires_at", (q) => q.lt("expiresAt", now))
      .collect();

    for (const row of expired) {
      await ctx.db.delete(row._id);
    }
    return expired.length;
  },
});
