import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { ProfileModal } from "./ProfileModal";

interface SwipeInterfaceProps {
  profile: any;
}

export function SwipeInterface({ profile }: SwipeInterfaceProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isProfileModalOpen, setProfileModalOpen] = useState(false);
  
  const jobs = useQuery(api.jobs.getJobsForSwipe);
  const applications = useQuery(api.jobs.getApplicationsForReview);
  const applyToJob = useMutation(api.jobs.applyToJob);
  const makeDecision = useMutation(api.jobs.makeDecision);

  const items = profile.userType === "job_seeker" ? jobs : applications;

  const handleSwipe = async (direction: "left" | "right") => {
    if (!items || currentIndex >= items.length) return;

    const currentItem = items[currentIndex];
    
    try {
      if (profile.userType === "job_seeker") {
        if (direction === "right") {
          await applyToJob({
            jobId: currentItem._id as any,
          });
          toast.success("Applied to job! 🎯");
        } else {
          toast.info("Passed on this job");
        }
      } else {
        await makeDecision({
          applicationId: currentItem._id as any,
          decision: direction === "right" ? "accept" : "reject",
        });
        
        if (direction === "right") {
          toast.success("Candidate accepted! 🎉");
        } else {
          toast.info("Candidate declined");
        }
      }

      setCurrentIndex(prev => prev + 1);
    } catch (error) {
      toast.error("Failed to process action");
      console.error(error);
    }
  };

  if (!items) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (items.length === 0 || currentIndex >= items.length) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">All caught up!</h2>
          <p className="text-gray-600">
            {profile.userType === "job_seeker" 
              ? "No more jobs to review right now. Check back later for new opportunities!"
              : "No more applications to review right now. Check back later for new candidates!"
            }
          </p>
        </div>
      </div>
    );
  }

  const currentItem = items[currentIndex];

  return (
    <div className="flex items-center justify-center h-full p-8">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div 
            className="cursor-pointer"
            onClick={() => profile.userType === 'recruiter' && setProfileModalOpen(true)}
          >
            <div className="h-64 bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
              {profile.userType === "job_seeker" ? (
                <div className="text-center text-white">
                  <div className="text-4xl mb-2">💼</div>
                  <h3 className="text-xl font-bold">{(currentItem as any).company}</h3>
                </div>
              ) : (
                <div className="text-center text-white">
                  {(currentItem as any).candidate?.profileImageUrl ? (
                    <img 
                      src={(currentItem as any).candidate.profileImageUrl} 
                      alt={(currentItem as any).candidate.name}
                      className="w-32 h-32 rounded-full object-cover mx-auto"
                    />
                  ) : (
                    <div className="w-32 h-32 rounded-full bg-white/20 flex items-center justify-center mx-auto">
                      <span className="text-4xl">👤</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-6">
              {profile.userType === "job_seeker" ? (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{(currentItem as any).title}</h2>
                  <p className="text-lg text-gray-600 mb-2">{(currentItem as any).company}</p>
                  <p className="text-sm text-gray-500 mb-4">📍 {(currentItem as any).location}</p>
                  
                  {(currentItem as any).salary && (
                    <p className="text-lg font-semibold text-green-600 mb-4">💰 {(currentItem as any).salary}</p>
                  )}
                  
                  <p className="text-gray-700 mb-4">{(currentItem as any).description}</p>
                  
                  {(currentItem as any).requirements && (currentItem as any).requirements.length > 0 && (
                    <div className="mb-4">
                      <h4 className="font-semibold text-gray-900 mb-2">Requirements:</h4>
                      <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                        {(currentItem as any).requirements.map((req: string, index: number) => (
                          <li key={index}>{req}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>🏷️ {(currentItem as any).jobType}</span>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                    <h3 className="font-semibold text-blue-900">Applied for: {(currentItem as any).job?.title}</h3>
                    <p className="text-sm text-blue-700">{(currentItem as any).job?.company}</p>
                  </div>
                  
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{(currentItem as any).candidate?.name}</h2>
                  <p className="text-sm text-gray-500 mb-4">📍 {(currentItem as any).candidate?.location}</p>
                  
                  <p className="text-gray-700 mb-4 line-clamp-3">{(currentItem as any).candidate?.bio}</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-center space-x-8 p-6 bg-gray-50">
            <button
              onClick={() => handleSwipe("left")}
              className="w-16 h-16 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-2xl transition-colors shadow-lg"
            >
              ❌
            </button>
            <button
              onClick={() => handleSwipe("right")}
              className="w-16 h-16 bg-green-500 hover:bg-green-600 text-white rounded-full flex items-center justify-center text-2xl transition-colors shadow-lg"
            >
              {profile.userType === "job_seeker" ? "📝" : "❤️"}
            </button>
          </div>
        </div>

        <div className="mt-4 text-center text-sm text-gray-500">
          {currentIndex + 1} of {items.length}
        </div>
      </div>
      {isProfileModalOpen && (
        <ProfileModal 
          profile={(currentItem as any).candidate} 
          onClose={() => setProfileModalOpen(false)} 
        />
      )}
    </div>
  );
}
