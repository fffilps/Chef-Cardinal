import { X } from "lucide-react";

interface ProfileModalProps {
  profile: any;
  onClose: () => void;
}

export function ProfileModal({ profile, onClose }: ProfileModalProps) {
  if (!profile) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800">
            <X size={24} />
          </button>
          
          <div className="flex items-center space-x-4 mb-6">
            <div className="w-20 h-20 rounded-full bg-gray-200">
              {profile.profileImageUrl && (
                <img src={profile.profileImageUrl} alt={profile.name} className="w-20 h-20 rounded-full object-cover" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{profile.name}</h1>
              <p className="text-gray-600">{profile.location}</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">About</h3>
              <p className="text-gray-700">{profile.bio}</p>
            </div>

            {profile.skills && profile.skills.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((skill: string, index: number) => (
                    <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {profile.experience && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Experience</h3>
                  <p className="text-gray-700">{profile.experience}</p>
                </div>
              )}

              {profile.education && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Education</h3>
                  <p className="text-gray-700">{profile.education}</p>
                </div>
              )}
            </div>

            {profile.desiredSalary && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Desired Salary</h3>
                <p className="text-gray-700">${profile.desiredSalary.toLocaleString()}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
