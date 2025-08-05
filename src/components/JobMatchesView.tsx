import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ChatInterface } from "./ChatInterface";
import { ArrowLeft } from "lucide-react";

interface JobMatchesViewProps {
  job: any;
  onBack: () => void;
}

export function JobMatchesView({ job, onBack }: JobMatchesViewProps) {
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const matches = useQuery(api.matches.getMatchesForJob, { jobId: job._id });
  const profile = useQuery(api.profiles.getCurrentProfile);

  if (selectedMatch && profile) {
    return (
      <ChatInterface
        match={selectedMatch}
        currentUserId={profile.userId}
        onBack={() => setSelectedMatch(null)}
      />
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6">
        <div className="flex items-center mb-6">
          <button onClick={onBack} className="mr-4 text-gray-600 hover:text-gray-900">
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
            <p className="text-gray-600">Matches for this job</p>
          </div>
        </div>

        {matches && matches.length > 0 ? (
          <div className="space-y-4">
            {matches.map((match) => (
              <div
                key={match._id}
                onClick={() => setSelectedMatch(match)}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-full bg-gray-200">
                    {match.jobSeekerProfile?.profileImageUrl && (
                      <img src={match.jobSeekerProfile.profileImageUrl} alt={match.jobSeekerProfile.name} className="w-12 h-12 rounded-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{match.jobSeekerProfile?.name}</h3>
                    <p className="text-sm text-gray-500 truncate">{match.lastMessage ?? "No messages yet"}</p>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                        match.status === "matched" ? "bg-green-100 text-green-800" :
                        match.status === "interview" ? "bg-yellow-100 text-yellow-800" :
                        match.status === "hired" ? "bg-blue-100 text-blue-800" :
                        "bg-red-100 text-red-800"
                      }`}>
                        {match.status}
                      </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">No matches for this job yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
