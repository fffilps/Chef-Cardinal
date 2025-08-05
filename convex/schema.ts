import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  profiles: defineTable({
    userId: v.id("users"),
    userType: v.union(v.literal("job_seeker"), v.literal("recruiter")),
    
    // Common fields
    name: v.string(),
    bio: v.string(),
    location: v.string(),
    profileImage: v.optional(v.id("_storage")),
    
    // Job seeker specific fields
    skills: v.optional(v.array(v.string())),
    experience: v.optional(v.string()),
    education: v.optional(v.string()),
    resume: v.optional(v.id("_storage")),
    desiredSalary: v.optional(v.number()),
    
    // Recruiter specific fields
    company: v.optional(v.string()),
    companySize: v.optional(v.string()),
    industry: v.optional(v.string()),
    website: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_user_type", ["userType"]),

  jobs: defineTable({
    recruiterId: v.id("users"),
    title: v.string(),
    description: v.string(),
    company: v.string(),
    location: v.string(),
    salary: v.optional(v.string()),
    requirements: v.array(v.string()),
    benefits: v.optional(v.array(v.string())),
    jobType: v.string(), // "full-time", "part-time", "contract", "remote"
    isActive: v.boolean(),
  })
    .index("by_recruiter", ["recruiterId"])
    .index("by_active", ["isActive"]),

  // Job applications - when candidates swipe right on jobs
  applications: defineTable({
    jobId: v.id("jobs"),
    candidateId: v.id("users"),
    status: v.union(
      v.literal("pending"), // Waiting for recruiter decision
      v.literal("accepted"), // Recruiter swiped right
      v.literal("rejected")  // Recruiter swiped left
    ),
  })
    .index("by_job", ["jobId"])
    .index("by_candidate", ["candidateId"])
    .index("by_job_status", ["jobId", "status"]),

  // Recruiter decisions on applications
  recruiter_decisions: defineTable({
    applicationId: v.id("applications"),
    recruiterId: v.id("users"),
    decision: v.union(v.literal("accept"), v.literal("reject")),
  })
    .index("by_application", ["applicationId"])
    .index("by_recruiter", ["recruiterId"]),

  // Matches only created when recruiter accepts
  matches: defineTable({
    jobSeekerId: v.id("users"),
    recruiterId: v.id("users"),
    jobId: v.id("jobs"),
    applicationId: v.id("applications"),
    status: v.union(v.literal("matched"), v.literal("interview"), v.literal("hired"), v.literal("closed")),
    lastMessage: v.optional(v.string()),
    lastMessageTime: v.optional(v.number()),
  })
    .index("by_job_seeker", ["jobSeekerId"])
    .index("by_recruiter", ["recruiterId"])
    .index("by_application", ["applicationId"])
    .index("by_job", ["jobId"]),

  messages: defineTable({
    matchId: v.id("matches"),
    senderId: v.id("users"),
    content: v.string(),
    timestamp: v.number(),
  })
    .index("by_match", ["matchId"])
    .index("by_match_timestamp", ["matchId", "timestamp"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
