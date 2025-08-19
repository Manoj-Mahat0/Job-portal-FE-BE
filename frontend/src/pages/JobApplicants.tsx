import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Button from '../components/ui/Button';
import { ApiService } from '../api/api';
import { 
  ArrowLeft,
  Users,
  FileText,
  Video,
  Globe,
  Calendar,
  MapPin,
  Building,
  Play,
  Pause,
  Mail,
  Phone,
  MessageSquare,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface Job {
  id: number;
  title: string;
  description: string;
  language: string;
  location: string;
  salary_min?: number;
  salary_max?: number;
  job_type: string;
  experience_level: string;
  requirements?: string;
  benefits?: string;
  created_at: string;
  recruiter_id: number;
}

interface Applicant {
  application_id: number;
  status: string;
  applied_at: string;
  notes?: string;
  candidate: {
    id: number;
    name: string;
    email: string;
    phone: string;
    language?: string;
    subtitle?: string;
    address?: string;
    cv?: string;
    video?: string;
    masked_name?: string;
    masked_email?: string;
    masked_phone?: string;
    skills?: string;
  };
}

const JobApplicants: React.FC = () => {
  const navigate = useNavigate();
  const { jobId } = useParams();
  const [job, setJob] = useState<Job | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [playingVideos, setPlayingVideos] = useState<{ [key: number]: boolean }>({});
  
  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
    });

    // Check if user is logged in and is a recruiter
    const userType = localStorage.getItem('user_type');
    const userData = localStorage.getItem('user_data');
    
    if (!userData || userType !== 'recruiter') {
      navigate('/recruiter/login');
      return;
    }

    if (jobId) {
      loadJobAndApplicants();
    }
  }, [navigate, jobId]);

  const loadJobAndApplicants = async () => {
    try {
      setLoading(true);
      
      // Load job details
      const jobResponse = await ApiService.getJobById(parseInt(jobId!));
      setJob(jobResponse.data);
      
      // Load applicants with masked data
      const applicantsResponse = await ApiService.getJobApplicants(parseInt(jobId!));
      setApplicants(applicantsResponse.data);
    } catch (err: any) {
      setError('Failed to load job and applicants. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVideoPlay = (candidateId: number) => {
    setPlayingVideos(prev => ({ ...prev, [candidateId]: true }));
  };

  const handleVideoPause = (candidateId: number) => {
    setPlayingVideos(prev => ({ ...prev, [candidateId]: false }));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'applied': 'bg-blue-100 text-blue-800',
      'reviewed': 'bg-yellow-100 text-yellow-800',
      'shortlisted': 'bg-green-100 text-green-800',
      'rejected': 'bg-red-100 text-red-800',
      'hired': 'bg-purple-100 text-purple-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const handleShortlist = async (applicant: Applicant) => {
    try {
      await ApiService.updateApplicationStatus(applicant.application_id, 'shortlisted');
      toast.success('Candidate shortlisted successfully!');
      
      // Update the local state
      setApplicants(prev => prev.map(app => 
        app.application_id === applicant.application_id 
          ? { ...app, status: 'shortlisted' }
          : app
      ));
    } catch (error) {
      console.error('Error shortlisting candidate:', error);
      toast.error('Failed to shortlist candidate');
    }
  };

  const handleContactCandidate = async (applicant: Applicant) => {
    try {
      // Fetch unmasked candidate data for contact purposes
      const unmaskedResponse = await ApiService.getJobApplicantsUnmasked(parseInt(jobId!));
      const unmaskedApplicant = unmaskedResponse.data.find(
        (app: any) => app.application_id === applicant.application_id
      );
      
      if (unmaskedApplicant) {
        navigate('/contact-candidate', {
          state: {
            contactData: {
              applicationId: applicant.application_id,
              candidate: unmaskedApplicant.candidate,
              jobTitle: job?.title || 'Unknown Position'
            }
          }
        });
      } else {
        // Fallback to masked data if unmasked data is not available
        navigate('/contact-candidate', {
          state: {
            contactData: {
              applicationId: applicant.application_id,
              candidate: applicant.candidate,
              jobTitle: job?.title || 'Unknown Position'
            }
          }
        });
      }
    } catch (error) {
      console.error('Error fetching unmasked candidate data:', error);
      // Fallback to masked data if there's an error
      navigate('/contact-candidate', {
        state: {
          contactData: {
            applicationId: applicant.application_id,
            candidate: applicant.candidate,
            jobTitle: job?.title || 'Unknown Position'
          }
        }
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading applicants...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Job not found</h3>
          <Button onClick={() => navigate('/recruiter/my-jobs')}>
            Back to My Jobs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/recruiter/my-jobs')}
                className="inline-flex items-center text-primary-600 hover:text-primary-700"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to My Jobs
              </button>
              <div className="w-10 h-10 bg-gradient-to-r from-primary-600 to-purple-600 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Applicants for {job.title}</h1>
                <p className="text-sm text-gray-600">View all candidates who applied for this position</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600">Total Applicants</div>
              <div className="text-2xl font-bold text-primary-600">{applicants.length}</div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Job Details Card */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8" data-aos="fade-up">
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-primary-600 to-purple-600 rounded-lg flex items-center justify-center">
              <Building className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">{job.title}</h2>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span className="flex items-center">
                  <MapPin className="w-4 h-4 mr-1" />
                  {job.location}
                </span>
                <span className="flex items-center">
                  <Globe className="w-4 h-4 mr-1" />
                  {job.language}
                </span>
                <span className="flex items-center">
                  <Calendar className="w-4 h-4 mr-1" />
                  Posted {formatDate(job.created_at)}
                </span>
              </div>
            </div>
          </div>
          <p className="text-gray-600">{job.description}</p>
        </div>

        {/* Applicants List */}
        <div className="space-y-6">
          {applicants.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg shadow-sm border">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No applicants yet</h3>
              <p className="text-gray-600">Candidates will appear here once they apply for this job</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {applicants.map((applicant) => (
                <div key={applicant.application_id} className="bg-white rounded-lg shadow-sm border p-6" data-aos="fade-up">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">
                        {applicant.candidate.masked_name || applicant.candidate.name}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                        <span className="flex items-center">
                          <Globe className="w-4 h-4 mr-1" />
                          {applicant.candidate.language || 'Not specified'}
                        </span>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(applicant.status)}`}>
                          {applicant.status.charAt(0).toUpperCase() + applicant.status.slice(1)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Video Section */}
                  {applicant.candidate.video && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Video Introduction</h4>
                      <div className="relative rounded-lg overflow-hidden bg-gray-100">
                        {applicant.candidate.video.endsWith('.html') ? (
                          // For test HTML files, show an iframe
                          <iframe
                            src={`https://jobsy.systaio.com/${applicant.candidate.video}`}
                            className="w-full h-48"
                            frameBorder="0"
                            title="Video Introduction"
                          />
                        ) : (
                          // For actual video files
                          <video
                            className="w-full h-48 object-cover"
                            autoPlay
                            muted
                            loop
                            onPlay={() => handleVideoPlay(applicant.candidate.id)}
                            onPause={() => handleVideoPause(applicant.candidate.id)}
                            onError={(e) => console.error('Video error:', e)}
                          >
                            <source src={`https://jobsy.systaio.com/${applicant.candidate.video}`} type="video/mp4" />
                            Your browser does not support the video tag.
                          </video>
                        )}
                        {!applicant.candidate.video.endsWith('.html') && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            {!playingVideos[applicant.candidate.id] && (
                              <div className="bg-black bg-opacity-50 rounded-full p-3">
                                <Play className="w-6 h-6 text-white" />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="text-sm text-gray-600 space-y-2 mb-4">
                    <p><strong>Email:</strong> {applicant.candidate.masked_email || applicant.candidate.email}</p>
                    <p><strong>Phone:</strong> {applicant.candidate.masked_phone || applicant.candidate.phone}</p>
                    
                    <p><strong>Applied:</strong> {formatDate(applicant.applied_at)}</p>
                    {(applicant.candidate.masked_name || applicant.candidate.masked_email || applicant.candidate.masked_phone) && (
                      <p className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                        <strong>Note:</strong> Candidate information is masked for privacy. Click "Contact Candidate" to view full details.
                      </p>
                    )}
                  </div>

                  


                  {/* Skills Section */}
                  {applicant.candidate.skills && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {applicant.candidate.skills.split(',').map((skill: string, index: number) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                          >
                            {skill.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex space-x-2 pt-4 border-t border-gray-200">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleContactCandidate(applicant)}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Contact Candidate
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobApplicants; 