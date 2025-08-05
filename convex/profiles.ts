import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getCurrentProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) return null;

    let profileImageUrl = null;
    if (profile.profileImage) {
      profileImageUrl = await ctx.storage.getUrl(profile.profileImage);
    }

    let resumeUrl = null;
    if (profile.resume) {
      resumeUrl = await ctx.storage.getUrl(profile.resume);
    }

    return {
      ...profile,
      profileImageUrl,
      resumeUrl,
    };
  },
});

export const createProfile = mutation({
  args: {
    userType: v.union(v.literal("job_seeker"), v.literal("recruiter")),
    name: v.string(),
    bio: v.string(),
    location: v.string(),
    profileImage: v.optional(v.id("_storage")),
    
    // Job seeker fields
    skills: v.optional(v.array(v.string())),
    experience: v.optional(v.string()),
    education: v.optional(v.string()),
    resume: v.optional(v.id("_storage")),
    desiredSalary: v.optional(v.number()),
    
    // Recruiter fields
    company: v.optional(v.string()),
    companySize: v.optional(v.string()),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if profile already exists
    const existingProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (existingProfile) {
      throw new Error("Profile already exists");
    }

    return await ctx.db.insert("profiles", {
      userId,
      ...args,
    });
  },
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    bio: v.optional(v.string()),
    location: v.optional(v.string()),
    profileImage: v.optional(v.id("_storage")),
    
    // Job seeker fields
    skills: v.optional(v.array(v.string())),
    experience: v.optional(v.string()),
    education: v.optional(v.string()),
    resume: v.optional(v.id("_storage")),
    desiredSalary: v.optional(v.number()),
    
    // Recruiter fields
    company: v.optional(v.string()),
    companySize: v.optional(v.string()),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) throw new Error("Profile not found");

    const updates = Object.fromEntries(
      Object.entries(args).filter(([_, value]) => value !== undefined)
    );

    await ctx.db.patch(profile._id, updates);
    return profile._id;
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    
    return await ctx.storage.generateUploadUrl();
  },
});
