import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ChatInterface } from "./ChatInterface";

interface MatchesListProps {
  profile: any;
}

export function MatchesList({ profile }: MatchesListProps) {
  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const matches = useQuery(api.matches.getMyMatches);

  if (!matches) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (selectedMatch) {
    return (
      <ChatInterface 
        match={selectedMatch} 
        currentUserId={profile.userId}
        onBack={() => setSelectedMatch(null)}
      />
    );
  }

  if (matches.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-6xl mb-4">💔</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No matches yet</h2>
          <p className="text-gray-600">
            Start swiping to find your perfect {profile.userType === "job_seeker" ? "job" : "candidate"}!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Your Matches</h1>
        
        <div className="space-y-4">
          {matches.map((match) => {
            const otherProfile = profile.userType === "job_seeker" 
              ? match.recruiterProfile 
              : match.jobSeekerProfile;
            
            return (
              <div
                key={match._id}
                onClick={() => setSelectedMatch(match)}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                    {otherProfile?.profileImageUrl ? (
                      <img 
                        src={otherProfile.profileImageUrl} 
                        alt={otherProfile.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-white text-xl">👤</span>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900">{otherProfile?.name}</h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        match.status === "matched" ? "bg-green-100 text-green-800" :
                        match.status === "interview" ? "bg-yellow-100 text-yellow-800" :
                        match.status === "hired" ? "bg-blue-100 text-blue-800" :
                        "bg-red-100 text-red-800"
                      }`}>
                        {match.status}
                      </span>
                    </div>
                    
                    {match.job && (
                      <p className="text-sm text-gray-600">💼 {match.job.title}</p>
                    )}
                    
                    {match.lastMessage && (
                      <p className="text-sm text-gray-500 mt-1 truncate">
                        {match.lastMessage}
                      </p>
                    )}
                    
                    {match.lastMessageTime && (
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(match.lastMessageTime).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  
                  <div className="text-gray-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
