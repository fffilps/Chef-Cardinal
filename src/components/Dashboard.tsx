import { useState } from "react";
import { SwipeInterface } from "./SwipeInterface";
import { MatchesList } from "./MatchesList";
import { ProfileView } from "./ProfileView";
import { JobsList } from "./JobsList";

interface DashboardProps {
  profile: any;
}

export function Dashboard({ profile }: DashboardProps) {
  const [activeTab, setActiveTab] = useState("swipe");

  const tabs = [
    { 
      id: "swipe", 
      label: profile.userType === "job_seeker" ? "Find Jobs" : "Review Applications", 
      icon: profile.userType === "job_seeker" ? "🔍" : "📋"
    },
    { id: "matches", label: "Matches", icon: "💝" },
    { id: "profile", label: "Profile", icon: "👤" },
    ...(profile.userType === "recruiter" ? [{ id: "jobs", label: "My Jobs", icon: "💼" }] : []),
  ];

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 p-4">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Welcome back!</h2>
          <p className="text-sm text-gray-600">{profile.name}</p>
          <span className="inline-block mt-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
            {profile.userType === "job_seeker" ? "Job Seeker" : "Recruiter"}
          </span>
        </div>

        <nav className="space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                activeTab === tab.id
                  ? "bg-blue-100 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <span className="text-lg">{tab.icon}</span>
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "swipe" && <SwipeInterface profile={profile} />}
        {activeTab === "matches" && <MatchesList profile={profile} />}
        {activeTab === "profile" && <ProfileView profile={profile} />}
        {activeTab === "jobs" && profile.userType === "recruiter" && <JobsList />}
      </div>
    </div>
  );
}
