import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { PlusCircle } from "lucide-react";
import { JobMatchesView } from "./JobMatchesView";

export function JobsList() {
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const myJobs = useQuery(api.jobs.getMyJobs);

  if (selectedJob) {
    return <JobMatchesView job={selectedJob} onBack={() => setSelectedJob(null)} />;
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Job Postings</h1>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <PlusCircle size={20} />
            <span>Create Job</span>
          </button>
        </div>

        {myJobs && myJobs.length > 0 ? (
          <div className="space-y-4">
            {myJobs.map((job) => (
              <div
                key={job._id}
                onClick={() => setSelectedJob(job)}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
              >
                <h2 className="font-semibold text-lg text-gray-900">{job.title}</h2>
                <p className="text-gray-600">{job.company}</p>
                <p className="text-sm text-gray-500 mt-1">{job.location}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">You haven't posted any jobs yet.</p>
          </div>
        )}
      </div>
      {isCreateModalOpen && <CreateJobModal onClose={() => setCreateModalOpen(false)} />}
    </div>
  );
}

function CreateJobModal({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    company: "",
    location: "",
    salary: "",
    requirements: "",
    benefits: "",
    jobType: "full-time",
  });
  const createJob = useMutation(api.jobs.createJob);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createJob({
        ...formData,
        requirements: formData.requirements.split(",").map((s) => s.trim()).filter(Boolean),
        benefits: formData.benefits.split(",").map((s) => s.trim()).filter(Boolean),
      });
      toast.success("Job created successfully!");
      onClose();
    } catch (error) {
      toast.error("Failed to create job");
      console.error(error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-20">
      <div className="bg-white rounded-lg p-8 max-w-lg w-full">
        <h2 className="text-xl font-bold mb-4">Create New Job</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input name="title" placeholder="Job Title" onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full p-2 border rounded" />
          <textarea name="description" placeholder="Description" onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full p-2 border rounded" />
          <input name="company" placeholder="Company" onChange={(e) => setFormData({...formData, company: e.target.value})} className="w-full p-2 border rounded" />
          <input name="location" placeholder="Location" onChange={(e) => setFormData({...formData, location: e.target.value})} className="w-full p-2 border rounded" />
          <input name="salary" placeholder="Salary (e.g., $100,000)" onChange={(e) => setFormData({...formData, salary: e.target.value})} className="w-full p-2 border rounded" />
          <input name="requirements" placeholder="Requirements (comma-separated)" onChange={(e) => setFormData({...formData, requirements: e.target.value})} className="w-full p-2 border rounded" />
          <input name="benefits" placeholder="Benefits (comma-separated)" onChange={(e) => setFormData({...formData, benefits: e.target.value})} className="w-full p-2 border rounded" />
          <select name="jobType" value={formData.jobType} onChange={(e) => setFormData({...formData, jobType: e.target.value})} className="w-full p-2 border rounded">
            <option value="full-time">Full-time</option>
            <option value="part-time">Part-time</option>
            <option value="contract">Contract</option>
            <option value="remote">Remote</option>
          </select>
          <div className="flex justify-end space-x-2">
            <button type="button" onClick={onClose} className="py-2 px-4 bg-gray-200 rounded">Cancel</button>
            <button type="submit" className="py-2 px-4 bg-blue-600 text-white rounded">Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}
