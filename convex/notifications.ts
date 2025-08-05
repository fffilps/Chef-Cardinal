"use client";

import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";

export const sendDecisionEmail = internalAction({
  args: {
    applicationId: v.id("applications"),
    decision: v.union(v.literal("accept"), v.literal("reject")),
  },
  handler: async (ctx, args) => {
    const application = await ctx.runQuery(internal.jobs.getApplicationDetails, {
      applicationId: args.applicationId,
    });

    if (!application) {
      console.error("Application not found");
      return;
    }

    const { candidate, job, recruiter } = application;

    if (!candidate || !candidate.email) {
      console.error("Candidate or email not found");
      return;
    }

    if (!recruiter) {
      console.error("Recruiter not found");
      return;
    }

    const { Resend } = await import("resend");
    const resend = new Resend(process.env.CONVEX_RESEND_API_KEY);

    const subject = args.decision === "accept" 
      ? `Exciting news about your application for ${job.title}!`
      : `An update on your application for the ${job.title} role`;

    const htmlContent = args.decision === "accept" 
      ? `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #10b981;">🎉 Congratulations! You're In!</h2>
          <p>Fantastic news! <strong>${recruiter.company}</strong> was impressed with you and has selected you for the <strong>${job.title}</strong> position.</p>
          <p>Log in to Cardinal to view the offer and start the conversation!</p>
        </div>`
      : `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #6b7280;">Update on Your Application</h2>
          <p>Thank you for your interest in the <strong>${job.title}</strong> position at <strong>${job.company}</strong>.</p>
          <p>After careful consideration, the team has decided to move forward with other candidates at this time. We appreciate you taking the time to apply and encourage you to keep an eye on Cardinal for other opportunities.</p>
        </div>`;

    try {
      const { data, error } = await resend.emails.send({
        from: "Cardinal <noreply@cardinal.example.com>",
        to: candidate.email,
        subject,
        html: htmlContent,
      });

      if (error) {
        console.error('Failed to send email:', error);
      } else {
        console.log('Email sent successfully:', data);
      }
    } catch (error) {
      console.error('Error sending email:', error);
    }

    return null;
  },
});

export const sendStatusUpdateEmail = internalAction({
  args: {
    applicationId: v.id("applications"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const application = await ctx.runQuery(
      internal.jobs.getApplicationDetails,
      {
        applicationId: args.applicationId,
      }
    );

    if (!application) {
      console.error("Application not found");
      return;
    }

    const { candidate, job, recruiter } = application;

    if (!candidate || !candidate.email) {
      console.error("Candidate or email not found");
      return;
    }

    if (!recruiter) {
      console.error("Recruiter not found");
      return;
    }

    let subject = "";
    let htmlContent = "";

    switch (args.status) {
      case "interview":
        subject = `You're Invited to Interview for the ${job.title} Position!`;
        htmlContent = `<p>Get ready! <strong>${recruiter.company}</strong> was impressed by your application and would like to schedule an interview for the <strong>${job.title}</strong> position.</p>`;
        break;
      case "hired":
        subject = `Congratulations! You've Received an Offer for the ${job.title} Position!`;
        htmlContent = `<p>Incredible news! <strong>${recruiter.company}</strong> has extended an offer to you for the <strong>${job.title}</strong> position. Congratulations!</p>`;
        break;
      case "closed":
        subject = `Update on your application for ${job.title}`;
        htmlContent = `<p>The <strong>${job.title}</strong> position at <strong>${recruiter.company}</strong> has now been filled. Thank you for your application and interest.</p>`;
        break;
      default:
        return; 
    }

    const { Resend } = await import("resend");
    const resend = new Resend(process.env.CONVEX_RESEND_API_KEY);

    try {
      await resend.emails.send({
        from: "Cardinal <noreply@cardinal.example.com>",
        to: candidate.email,
        subject,
        html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #10b981;">Application Update</h2>
                ${htmlContent}
                <p>Log in to Cardinal to view details and continue the conversation.</p>
              </div>`,
      });
    } catch (error) {
      console.error("Error sending status update email:", error);
    }
  },
});