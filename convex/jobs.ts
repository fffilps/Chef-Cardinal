import { v } from "convex/values";
import { query, mutation, internalQuery } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";

export const getJobsForSwipe = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Get user profile to check if they're a job seeker
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.userType !== "job_seeker") return [];

    // Get all active jobs
    const allJobs = await ctx.db
      .query("jobs")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();

    // Get jobs already applied to
    const applications = await ctx.db
      .query("applications")
      .withIndex("by_candidate", (q) => q.eq("candidateId", userId))
      .collect();

    const appliedJobIds = new Set(applications.map(app => app.jobId));

    // Return jobs not yet applied to
    return allJobs.filter(job => !appliedJobIds.has(job._id));
  },
});

export const getApplicationsForReview = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    // Get user profile to check if they're a recruiter
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.userType !== "recruiter") return [];

    // Get recruiter's jobs
    const recruiterJobs = await ctx.db
      .query("jobs")
      .withIndex("by_recruiter", (q) => q.eq("recruiterId", userId))
      .collect();

    const jobIds = recruiterJobs.map(job => job._id);

    // Get pending applications for these jobs
    const applications = [];
    for (const jobId of jobIds) {
      const jobApplications = await ctx.db
        .query("applications")
        .withIndex("by_job_status", (q) => q.eq("jobId", jobId).eq("status", "pending"))
        .collect();
      applications.push(...jobApplications);
    }

    // Get applications already reviewed by this recruiter
    const decisions = await ctx.db
      .query("recruiter_decisions")
      .withIndex("by_recruiter", (q) => q.eq("recruiterId", userId))
      .collect();

    const reviewedApplicationIds = new Set(decisions.map(d => d.applicationId));

    // Filter out already reviewed applications
    const pendingApplications = applications.filter(app => !reviewedApplicationIds.has(app._id));

    // Enrich with candidate and job data
    return await Promise.all(pendingApplications.map(async (application) => {
      const candidate = await ctx.db
        .query("profiles")
        .withIndex("by_user", (q) => q.eq("userId", application.candidateId))
        .unique();

      const job = await ctx.db.get(application.jobId);

      let profileImageUrl = null;
      if (candidate?.profileImage) {
        profileImageUrl = await ctx.storage.getUrl(candidate.profileImage);
      }

      return {
        ...application,
        candidate: candidate ? { ...candidate, profileImageUrl } : null,
        job,
      };
    }));
  },
});

export const getMyJobs = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("jobs")
      .withIndex("by_recruiter", (q) => q.eq("recruiterId", userId))
      .order("desc")
      .collect();
  },
});

export const createJob = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    company: v.string(),
    location: v.string(),
    salary: v.optional(v.string()),
    requirements: v.array(v.string()),
    benefits: v.optional(v.array(v.string())),
    jobType: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify user is a recruiter
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile || profile.userType !== "recruiter") {
      throw new Error("Only recruiters can create jobs");
    }

    return await ctx.db.insert("jobs", {
      recruiterId: userId,
      isActive: true,
      ...args,
    });
  },
});

// Candidates apply to jobs (swipe right)
export const applyToJob = mutation({
  args: {
    jobId: v.id("jobs"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if already applied
    const existingApplication = await ctx.db
      .query("applications")
      .withIndex("by_candidate", (q) => q.eq("candidateId", userId))
      .filter((q) => q.eq(q.field("jobId"), args.jobId))
      .unique();

    if (existingApplication) {
      throw new Error("Already applied to this job");
    }

    // Create application
    return await ctx.db.insert("applications", {
      jobId: args.jobId,
      candidateId: userId,
      status: "pending",
    });
  },
});

// Recruiters make decisions on applications
export const makeDecision = mutation({
  args: {
    applicationId: v.id("applications"),
    decision: v.union(v.literal("accept"), v.literal("reject")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Get the application
    const application = await ctx.db.get(args.applicationId);
    if (!application) throw new Error("Application not found");

    // Get the job to verify recruiter ownership
    const job = await ctx.db.get(application.jobId);
    if (!job || job.recruiterId !== userId) {
      throw new Error("Not authorized to make decisions on this application");
    }

    // Check if decision already made
    const existingDecision = await ctx.db
      .query("recruiter_decisions")
      .withIndex("by_application", (q) => q.eq("applicationId", args.applicationId))
      .unique();

    if (existingDecision) {
      throw new Error("Decision already made on this application");
    }

    // Record the decision
    await ctx.db.insert("recruiter_decisions", {
      applicationId: args.applicationId,
      recruiterId: userId,
      decision: args.decision,
    });

    // Update application status
    const newStatus = args.decision === "accept" ? "accepted" : "rejected";
    await ctx.db.patch(args.applicationId, { status: newStatus });

    // If accepted, create a match
    if (args.decision === "accept") {
      await ctx.db.insert("matches", {
        jobSeekerId: application.candidateId,
        recruiterId: userId,
        jobId: application.jobId,
        applicationId: args.applicationId,
        status: "matched",
      });
    }

    // Schedule email notification
    await ctx.scheduler.runAfter(0, internal.notifications.sendDecisionEmail, {
      applicationId: args.applicationId,
      decision: args.decision,
    });

    return null;
  },
});

export const getApplicationDetails = internalQuery({
  args: {
    applicationId: v.id("applications"),
  },
  handler: async (ctx, args) => {
    const application = await ctx.db.get(args.applicationId);
    if (!application) return null;

    const job = await ctx.db.get(application.jobId);
    if (!job) return null;

    const candidate = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", application.candidateId))
      .unique();

    const recruiter = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", job.recruiterId))
      .unique();

    const candidateUser = await ctx.db.get(application.candidateId);

    return {
      application,
      job,
      candidate: candidate ? { ...candidate, email: candidateUser?.email } : null,
      recruiter,
    };
  },
});
