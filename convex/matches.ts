import { v } from "convex/values";
import { query, mutation, internalQuery } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import { Doc, Id } from "./_generated/dataModel";

export const getMyMatches = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Get user profile to determine user type
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) return [];

    let matches;
    if (profile.userType === "job_seeker") {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_job_seeker", (q) => q.eq("jobSeekerId", userId))
        .collect();
    } else {
      matches = await ctx.db
        .query("matches")
        .withIndex("by_recruiter", (q) => q.eq("recruiterId", userId))
        .collect();
    }

    // Enrich matches with profile and job data
    return await Promise.all(matches.map(async (match) => {
      const jobSeekerProfile = await ctx.db
        .query("profiles")
        .withIndex("by_user", (q) => q.eq("userId", match.jobSeekerId))
        .unique();

      const recruiterProfile = await ctx.db
        .query("profiles")
        .withIndex("by_user", (q) => q.eq("userId", match.recruiterId))
        .unique();

      let job = null;
      if (match.jobId) {
        job = await ctx.db.get(match.jobId);
      }

      let jobSeekerImageUrl = null;
      if (jobSeekerProfile?.profileImage) {
        jobSeekerImageUrl = await ctx.storage.getUrl(jobSeekerProfile.profileImage);
      }

      let recruiterImageUrl = null;
      if (recruiterProfile?.profileImage) {
        recruiterImageUrl = await ctx.storage.getUrl(recruiterProfile.profileImage);
      }

      return {
        ...match,
        jobSeekerProfile: jobSeekerProfile ? { ...jobSeekerProfile, profileImageUrl: jobSeekerImageUrl } : null,
        recruiterProfile: recruiterProfile ? { ...recruiterProfile, profileImageUrl: recruiterImageUrl } : null,
        job,
      };
    }));
  },
});

export const getMatchesForJob = query({
  args: { jobId: v.id("jobs") },
  handler: async (ctx, args): Promise<(Doc<"matches"> & { jobSeekerProfile: Doc<"profiles"> & { profileImageUrl: string | null } | null, job: Doc<"jobs"> | null })[]> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const job = await ctx.db.get(args.jobId);
    if (!job || job.recruiterId !== userId) {
      throw new Error("Not authorized to view matches for this job");
    }

    const matches = await ctx.db
      .query("matches")
      .withIndex("by_job", (q) => q.eq("jobId", args.jobId))
      .collect();

    const matchesWithDetails = await Promise.all(
      matches.map(async (match) => {
        const jobSeekerProfile = await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", match.jobSeekerId))
          .unique();

        let jobSeekerImageUrl = null;
        if (jobSeekerProfile?.profileImage) {
          jobSeekerImageUrl = await ctx.storage.getUrl(
            jobSeekerProfile.profileImage
          );
        }
        
        const job = await ctx.db.get(match.jobId);

        return {
          ...match,
          jobSeekerProfile: jobSeekerProfile
            ? { ...jobSeekerProfile, profileImageUrl: jobSeekerImageUrl }
            : null,
          job,
        };
      })
    );
    return matchesWithDetails.filter((m): m is Doc<"matches"> & { jobSeekerProfile: Doc<"profiles"> & { profileImageUrl: string | null } | null, job: Doc<"jobs"> | null } => m !== null);
  },
});

export const getMessages = query({
  args: { matchId: v.id("matches") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Verify user is part of this match
    const match = await ctx.db.get(args.matchId);
    if (!match || (match.jobSeekerId !== userId && match.recruiterId !== userId)) {
      throw new Error("Not authorized to view this match");
    }

    return await ctx.db
      .query("messages")
      .withIndex("by_match_timestamp", (q) => q.eq("matchId", args.matchId))
      .order("asc")
      .collect();
  },
});

export const sendMessage = mutation({
  args: {
    matchId: v.id("matches"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify user is part of this match
    const match = await ctx.db.get(args.matchId);
    if (!match || (match.jobSeekerId !== userId && match.recruiterId !== userId)) {
      throw new Error("Not authorized to send message to this match");
    }

    const timestamp = Date.now();

    // Insert message
    await ctx.db.insert("messages", {
      matchId: args.matchId,
      senderId: userId,
      content: args.content,
      timestamp,
    });

    // Update match with last message info
    await ctx.db.patch(args.matchId, {
      lastMessage: args.content,
      lastMessageTime: timestamp,
    });

    return null;
  },
});

export const updateMatchStatus = mutation({
  args: {
    matchId: v.id("matches"),
    status: v.union(v.literal("matched"), v.literal("interview"), v.literal("hired"), v.literal("closed")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify user is part of this match
    const match = await ctx.db.get(args.matchId);
    if (!match || (match.jobSeekerId !== userId && match.recruiterId !== userId)) {
      throw new Error("Not authorized to update this match");
    }

    await ctx.db.patch(args.matchId, {
      status: args.status,
    });

    await ctx.scheduler.runAfter(0, internal.notifications.sendStatusUpdateEmail, {
      applicationId: match.applicationId,
      status: args.status,
    });

    return null;
  },
});

export const getMatchDetails = internalQuery({
  args: { matchId: v.id("matches") },
  handler: async (ctx, args): Promise<{
    application: Doc<"applications">;
    job: Doc<"jobs">;
    candidate: (Doc<"profiles"> & { email: string | undefined; }) | null;
    recruiter: Doc<"profiles"> | null;
    match: Doc<"matches">;
} | null> => {
    const match = await ctx.db.get(args.matchId);
    if (!match) return null;

    const applicationDetails = await ctx.runQuery(
      internal.jobs.getApplicationDetails,
      { applicationId: match.applicationId }
    );
    if (!applicationDetails) return null;

    return {
      ...applicationDetails,
      match,
    };
  },
});
