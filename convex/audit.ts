import { v } from "convex/values";
import { internalMutation, mutation } from "./_generated/server";
import { provenanceValidator } from "./lib/provenance";

const toolCallValidator = v.object({
  toolName: v.string(),
  argsJson: v.optional(v.string()),
});

export const recordAuditEvent = mutation({
  args: {
    chatId: v.string(),
    userMessage: v.string(),
    persona: v.string(),
    assistantSummary: v.optional(v.string()),
    toolCalls: v.array(toolCallValidator),
    provenance: v.array(provenanceValidator),
    timestamp: v.number(),
  },
  returns: v.id("auditEvents"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("auditEvents", {
      chatId: args.chatId,
      userMessage: args.userMessage,
      persona: args.persona,
      assistantSummary: args.assistantSummary,
      toolCalls: args.toolCalls,
      provenance: args.provenance,
      timestamp: args.timestamp,
      createdAt: Date.now(),
    });
  },
});

export const purgeOldAuditEvents = internalMutation({
  args: {
    retentionDays: v.optional(v.number()),
  },
  returns: v.number(),
  handler: async (ctx, args) => {
    const retentionDays = args.retentionDays ?? 30;
    const cutoffTimestamp = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
    const staleEvents = await ctx.db
      .query("auditEvents")
      .withIndex("by_timestamp", (q) => q.lt("timestamp", cutoffTimestamp))
      .collect();

    for (const event of staleEvents) {
      await ctx.db.delete(event._id);
    }
    return staleEvents.length;
  },
});
