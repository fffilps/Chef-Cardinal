"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { Resend } from "resend";

export const sendEmail = action({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
    from: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const resend = new Resend(process.env.CONVEX_RESEND_API_KEY);

    try {
      const { data, error } = await resend.emails.send({
        from: args.from || "Cardinal <noreply@cardinal.example.com>",
        to: args.to,
        subject: args.subject,
        html: args.html,
      });

      if (error) {
        console.error('Failed to send email:', error);
        throw new Error(`Failed to send email: ${JSON.stringify(error)}`);
      }

      console.log('Email sent successfully:', data);
      return { success: true, data };
    } catch (error) {
      console.error('Error sending email:', error);
      throw new Error(`Error sending email: ${error}`);
    }
  },
});

export const sendWelcomeEmail = action({
  args: {
    to: v.string(),
    name: v.string(),
    userType: v.union(v.literal("job_seeker"), v.literal("recruiter")),
  },
  handler: async (ctx, args) => {
    const welcomeMessage = args.userType === "job_seeker" 
      ? "Start swiping to find your dream job!"
      : "Start reviewing candidates and posting jobs!";

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #2563eb; font-size: 32px; margin-bottom: 10px;">Welcome to Cardinal! 🎉</h1>
          <p style="color: #6b7280; font-size: 18px;">Swipe your way to your dream job</p>
        </div>
        
        <div style="background: linear-gradient(135deg, #3b82f6, #8b5cf6); padding: 30px; border-radius: 12px; color: white; text-align: center; margin-bottom: 30px;">
          <h2 style="margin: 0 0 15px 0;">Hi ${args.name}! 👋</h2>
          <p style="margin: 0; font-size: 16px; opacity: 0.9;">${welcomeMessage}</p>
        </div>
        
        <div style="background: #f9fafb; padding: 25px; border-radius: 8px; margin-bottom: 30px;">
          <h3 style="color: #374151; margin-top: 0;">Getting Started:</h3>
          <ul style="color: #6b7280; line-height: 1.6;">
            ${args.userType === "job_seeker" 
              ? `
                <li>Complete your profile with skills and experience</li>
                <li>Start swiping through job opportunities</li>
                <li>Connect with recruiters when you match</li>
                <li>Track your applications and interviews</li>
              `
              : `
                <li>Set up your company profile</li>
                <li>Post your first job opening</li>
                <li>Review and swipe on candidate applications</li>
                <li>Connect with top talent</li>
              `
            }
          </ul>
        </div>
        
        <div style="text-align: center; margin-top: 30px;">
          <p style="color: #6b7280; font-size: 14px;">
            Questions? Just reply to this email - we're here to help!
          </p>
        </div>
      </div>
    `;

    return await ctx.runAction(api.emails.sendEmail, {
      to: args.to,
      subject: "Welcome to Cardinal - Let's find your perfect match! 🚀",
      html: htmlContent,
    });
  },
});

export const sendMatchNotificationEmail = action({
  args: {
    to: v.string(),
    candidateName: v.string(),
    recruiterName: v.string(),
    jobTitle: v.string(),
    companyName: v.string(),
    isForCandidate: v.boolean(),
  },
  handler: async (ctx, args) => {
    const subject = args.isForCandidate
      ? `🎉 You matched with ${args.companyName}!`
      : `🎯 New match for ${args.jobTitle}!`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #10b981; font-size: 28px; margin-bottom: 10px;">It's a Match! 🎉</h1>
        </div>
        
        <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 30px; border-radius: 12px; color: white; text-align: center; margin-bottom: 30px;">
          ${args.isForCandidate 
            ? `
              <h2 style="margin: 0 0 15px 0;">Congratulations!</h2>
              <p style="margin: 0; font-size: 16px; opacity: 0.9;">
                ${args.recruiterName} from ${args.companyName} is interested in you for the ${args.jobTitle} position!
              </p>
            `
            : `
              <h2 style="margin: 0 0 15px 0;">Great News!</h2>
              <p style="margin: 0; font-size: 16px; opacity: 0.9;">
                ${args.candidateName} is interested in your ${args.jobTitle} position!
              </p>
            `
          }
        </div>
        
        <div style="background: #f0fdf4; padding: 25px; border-radius: 8px; margin-bottom: 30px; border-left: 4px solid #10b981;">
          <h3 style="color: #065f46; margin-top: 0;">What's Next?</h3>
          <p style="color: #047857; margin-bottom: 15px;">
            Log in to Cardinal to start the conversation and take the next step in your ${args.isForCandidate ? 'career' : 'hiring'} journey!
          </p>
          <div style="text-align: center;">
            <a href="#" style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">
              View Match
            </a>
          </div>
        </div>
        
        <div style="text-align: center; color: #6b7280; font-size: 14px;">
          <p>Happy matching! 💝</p>
        </div>
      </div>
    `;

    return await ctx.runAction("emails:sendEmail", {
      to: args.to,
      subject,
      html: htmlContent,
    });
  },
});

export const sendCustomEmail = action({
  args: {
    to: v.string(),
    subject: v.string(),
    message: v.string(),
    from: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #2563eb; font-size: 24px; margin-bottom: 10px;">Cardinal</h1>
            <div style="height: 2px; background: linear-gradient(90deg, #3b82f6, #8b5cf6); margin: 0 auto; width: 60px;"></div>
          </div>
          
          <div style="color: #374151; line-height: 1.6; font-size: 16px;">
            ${args.message.split('\n').map(paragraph => `<p style="margin-bottom: 15px;">${paragraph}</p>`).join('')}
          </div>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 14px;">
            <p>Sent via Cardinal - Swipe your way to your dream job</p>
          </div>
        </div>
      </div>
    `;

    return await ctx.runAction("emails:sendEmail", {
      to: args.to,
      subject: args.subject,
      html: htmlContent,
      from: args.from,
    });
  },
});
