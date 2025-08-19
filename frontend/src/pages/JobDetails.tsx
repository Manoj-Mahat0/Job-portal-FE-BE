import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Button from '../components/ui/Button';
import { ApiService } from '../api/api';
import { 
  ArrowLeft,
  Briefcase,
  Building,
  MapPin,
  Globe,
  DollarSign,
  Calendar,
  Clock,
  Users,
  Star,
  Heart,
  Share2,
  Send,
  Bookmark,
  Eye,
  Award,
  CheckCircle,
  ExternalLink,
  LogOut,
  User,
  Mail
} from 'lucide-react';

const JobDetails: React.FC = () => {
  const navigate = useNavigate();
  const { jobId } = useParams();
  const [searchParams] = useSearchParams();
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [checkingApplication, setCheckingApplication] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<string>('');
  const [applying, setApplying] = useState(false);
  const [similarJobs, setSimilarJobs] = useState<any[]>([]);
  const [loadingSimilarJobs, setLoadingSimilarJobs] = useState(false);

  // Load saved jobs from localStorage
  useEffect(() => {
    const savedJobsStr = localStorage.getItem('saved_jobs');
    if (savedJobsStr) {
      const savedJobsArray = JSON.parse(savedJobsStr);
      if (jobId && savedJobsArray.includes(parseInt(jobId))) {
        setSaved(true);
      }
    }
  }, [jobId]);

  useEffect(() => {
    const userDataStr = localStorage.getItem('user_data');
    const userToken = localStorage.getItem('user_token');
    const userType = localStorage.getItem('user_type');
    
    console.log('Loading user data from localStorage:', { userDataStr, userToken, userType });
    
    if (userDataStr && userToken && userType) {
      try {
        const parsedUserData = JSON.parse(userDataStr);
        // Add user_type to the user data object
        parsedUserData.user_type = userType;
        console.log('Parsed user data with type:', parsedUserData);
        setUserData(parsedUserData);
      } catch (error) {
        console.error('Error parsing user data:', error);
        navigate('/login');
        return;
      }
    } else {
      console.log('Missing user data, redirecting to login');
      navigate('/login');
      return;
    }

    if (jobId) {
      loadJobDetails();
    }

    // Check if user came from Apply Now button
    if (searchParams.get('apply') === 'true') {
      setShowApplyModal(true);
    }
  }, [jobId, navigate, searchParams]);

  const loadJobDetails = async () => {
    try {
      setLoading(true);
      const response = await ApiService.getJobById(parseInt(jobId!));
      setJob(response.data);
      
      // Check if user has already applied for this job
      if (userData && userData.user_type === 'candidate') {
        checkApplicationStatus();
      }
      
      // Fetch similar jobs
      fetchSimilarJobs();
    } catch (err: any) {
      console.error('Failed to load job details:', err);
    } finally {
      setLoading(false);
    }
  };

  const checkApplicationStatus = async () => {
    if (!userData || !jobId) return;
    
    try {
      setCheckingApplication(true);
      const response = await ApiService.checkApplicationStatus(parseInt(jobId), userData.id);
      
      if (response.data && response.data.status) {
        setHasApplied(true);
        setApplicationStatus(response.data.status);
      } else {
        setHasApplied(false);
        setApplicationStatus('');
      }
    } catch (error: any) {
      if (error.response?.status === 404) {
        // No application found
        setHasApplied(false);
        setApplicationStatus('');
      } else {
        console.error('Error checking application status:', error);
      }
    } finally {
      setCheckingApplication(false);
    }
  };

  const fetchSimilarJobs = async () => {
    if (!job) return;
    
    try {
      setLoadingSimilarJobs(true);
      const response = await ApiService.getAllJobs();
      
      if (response.data) {
        // Filter similar jobs based on job type and location
        const similar = response.data
          .filter((similarJob: any) => 
            similarJob.id !== job.id && // Exclude current job
            (similarJob.job_type === job.job_type || 
             similarJob.location === job.location)
          )
          .slice(0, 3); // Show max 3 similar jobs
        
        setSimilarJobs(similar);
      }
    } catch (error) {
      console.error('Error fetching similar jobs:', error);
    } finally {
      setLoadingSimilarJobs(false);
    }
  };

  const handleSaveJob = () => {
    const newSaved = !saved;
    setSaved(newSaved);
    
    // Update localStorage
    const savedJobsStr = localStorage.getItem('saved_jobs');
    let savedJobsArray = savedJobsStr ? JSON.parse(savedJobsStr) : [];
    
    if (newSaved) {
      if (!savedJobsArray.includes(job?.id)) {
        savedJobsArray.push(job?.id);
      }
    } else {
      savedJobsArray = savedJobsArray.filter((id: number) => id !== job?.id);
    }
    
    localStorage.setItem('saved_jobs', JSON.stringify(savedJobsArray));
  };

  const handleApply = async () => {
    console.log('Apply button clicked');
    console.log('User data:', userData);
    console.log('Job data:', job);
    console.log('User data type:', typeof userData);
    console.log('User data keys:', userData ? Object.keys(userData) : 'No user data');
    console.log('User type from localStorage:', localStorage.getItem('user_type'));
    console.log('User token from localStorage:', localStorage.getItem('user_token'));
    
    if (!userData || !job) {
      alert('Please log in to apply for this job');
      return;
    }

    try {
      // Check if user is a candidate
      console.log('Checking user type:', userData.user_type);
      if (userData.user_type !== 'candidate') {
        alert('Only candidates can apply for jobs');
        return;
      }

      // Set applying state
      setApplying(true);
      console.log('Calling API with jobId:', job.id, 'candidateId:', userData.id);
      
      // Call the API to apply for the job
      const response = await ApiService.applyForJob(job.id, userData.id);
      
      console.log('API response:', response);
      
      if (response.status === 200 || response.status === 201) {
        alert(`Successfully applied for ${job.title} at ${job.recruiter?.company_name}!`);
        // Update the application status
        setHasApplied(true);
        setApplicationStatus('applied');
        // Optionally redirect to applications page or show success state
      } else {
        alert('Failed to apply for the job. Please try again.');
      }
    } catch (error: any) {
      console.error('Error applying for job:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      
      if (error.response?.status === 400) {
        const errorMessage = error.response?.data?.detail || 'You have already applied for this job or there was an error with your application.';
        alert(errorMessage);
        // Even if there's an error, check if we're already applied
        await checkApplicationStatus();
      } else if (error.response?.status === 401) {
        alert('Please log in to apply for this job');
        navigate('/login');
      } else {
        alert('Failed to apply for the job. Please try again.');
      }
    } finally {
      // Always reset applying state
      setApplying(false);
    }
  };

  const formatSalary = (min: number | null, max: number | null) => {
    if (!min && !max) return 'Not specified';
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
    if (min) return `$${min.toLocaleString()}+`;
    if (max) return `Up to $${max.toLocaleString()}`;
    return 'Not specified';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getJobTypeColor = (jobType: string) => {
    const colors = {
      'full-time': 'bg-blue-100 text-blue-800',
      'part-time': 'bg-green-100 text-green-800',
      'contract': 'bg-purple-100 text-purple-800',
      'internship': 'bg-orange-100 text-orange-800'
    };
    return colors[jobType as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getExperienceLevelColor = (level: string) => {
    const colors = {
      'entry': 'bg-green-100 text-green-800',
      'mid': 'bg-yellow-100 text-yellow-800',
      'senior': 'bg-orange-100 text-orange-800',
      'lead': 'bg-red-100 text-red-800'
    };
    return colors[level as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <Briefcase className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Job Not Found</h2>
          <p className="text-gray-600 mb-4">The job you're looking for doesn't exist or has been removed.</p>
          
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
                                        <button 
               onClick={() => navigate('/candidate/dashboard')}
               className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
             >
               <ArrowLeft className="w-5 h-5" />
             </button>
              <div className="w-10 h-10 bg-gradient-to-r from-primary-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Briefcase className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold text-gray-900">JobPortal</span>
                <p className="text-xs text-gray-500">Job Details</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={handleSaveJob}
                className={`p-2 rounded-lg transition-colors ${
                  saved
                    ? 'text-red-500 bg-red-50 hover:bg-red-100'
                    : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                }`}
              >
                <Heart className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <Share2 className="w-5 h-5" />
              </button>
              <button 
                onClick={() => {
                  localStorage.removeItem('user_token');
                  localStorage.removeItem('user_type');
                  localStorage.removeItem('user_data');
                  localStorage.removeItem('saved_jobs');
                  navigate('/');
                }}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Job Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Job Header Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{job.title}</h1>
                  <div className="flex items-center space-x-4 text-gray-600 mb-4">
                    <div className="flex items-center space-x-1">
                      <Building className="w-4 h-4" />
                      <span className="font-medium">{job.recruiter?.company_name || 'Unknown Company'}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <MapPin className="w-4 h-4" />
                      <span>{job.location}</span>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-3 mb-6">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getJobTypeColor(job.job_type)}`}>
                      {job.job_type.replace('-', ' ')}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getExperienceLevelColor(job.experience_level)}`}>
                      {job.experience_level} Level
                    </span>
                    <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                      {job.language}
                    </span>
                  </div>

                  <div className="flex items-center space-x-6 text-sm text-gray-600">
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>Posted {formatDate(job.created_at)}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Clock className="w-4 h-4" />
                      <span>Full Time</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Users className="w-4 h-4" />
                      <span>Remote</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Salary Information */}
              <div className="bg-gradient-to-r from-primary-50 to-purple-50 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">Salary Range</h3>
                    <p className="text-2xl font-bold text-primary-600">{formatSalary(job.salary_min, job.salary_max)}</p>
                    <p className="text-sm text-gray-600 mt-1">Annual salary</p>
                  </div>
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-primary-600" />
                  </div>
                </div>
              </div>

              {/* Job Description */}
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">Job Description</h3>
                <div className="prose prose-gray max-w-none">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{job.description}</p>
                </div>
              </div>

              {/* Requirements */}
              {job.requirements && (
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                    <Star className="w-5 h-5 mr-2 text-yellow-500" />
                    Requirements
                  </h3>
                  <div className="bg-gray-50 rounded-xl p-6">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{job.requirements}</p>
                  </div>
                </div>
              )}

              {/* Benefits */}
              {job.benefits && (
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                    <Award className="w-5 h-5 mr-2 text-green-500" />
                    Benefits
                  </h3>
                  <div className="bg-green-50 rounded-xl p-6">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{job.benefits}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Apply Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
              <div className="text-center mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Interested in this position?</h3>
                <p className="text-sm text-gray-600">Apply now and take the next step in your career</p>
              </div>

              <div className="space-y-4">
                <Button 
                  onClick={handleApply}
                  disabled={hasApplied || checkingApplication || applying}
                  className={`w-full py-3 ${
                    hasApplied 
                      ? 'bg-green-600 hover:bg-green-700 text-white cursor-not-allowed' 
                      : 'bg-gradient-to-r from-primary-600 to-purple-600 hover:from-primary-700 hover:to-purple-700 text-white'
                  }`}
                >
                  {checkingApplication && (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Checking...
                    </>
                  )}
                  {!checkingApplication && applying && (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Applying...
                    </>
                  )}
                  {!checkingApplication && !applying && hasApplied && (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      {applicationStatus === 'applied' ? 'Applied' : 
                       applicationStatus === 'shortlisted' ? 'Shortlisted' :
                       applicationStatus === 'rejected' ? 'Rejected' :
                       applicationStatus === 'hired' ? 'Hired' :
                       'Application Submitted'}
                    </>
                  )}
                  {!checkingApplication && !applying && !hasApplied && (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Apply Now
                    </>
                  )}
                </Button>
                
                <Button 
                  variant="outline" 
                  onClick={handleSaveJob}
                  className="w-full"
                >
                  <Bookmark className="w-4 h-4 mr-2" />
                  {saved ? 'Saved' : 'Save Job'}
                </Button>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                  <span>Job Views</span>
                  <span className="font-medium">1,234</span>
                </div>
                <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                  <span>Applications</span>
                  <span className="font-medium">89</span>
                </div>
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>Days Left</span>
                  <span className="font-medium text-green-600">15 days</span>
                </div>
              </div>
            </div>

            {/* Company Info Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">About the Company</h3>
              
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-r from-primary-600 to-purple-600 rounded-xl flex items-center justify-center">
                  <Building className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">{job.recruiter?.company_name || 'Unknown Company'}</h4>
                  <p className="text-sm text-gray-600">Technology Company</p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                {job.recruiter?.name && (
                  <div className="flex items-center space-x-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">Recruiter: {job.recruiter.name}</span>
                  </div>
                )}
                {job.recruiter?.email && (
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{job.recruiter.email}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-600">{job.location}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Globe className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-600">Remote-friendly</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-600">50-100 employees</span>
                </div>
              </div>

            </div>

            {/* Similar Jobs Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Similar Jobs</h3>
              
              {loadingSimilarJobs ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-sm text-gray-600 mt-2">Loading similar jobs...</p>
                </div>
              ) : similarJobs.length > 0 ? (
                <div className="space-y-4">
                  {similarJobs.map((similarJob) => (
                    <div 
                      key={similarJob.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-primary-200 transition-colors cursor-pointer"
                      onClick={() => navigate(`/job/${similarJob.id}`)}
                    >
                      <h4 className="font-semibold text-gray-900 mb-1">{similarJob.title}</h4>
                      <p className="text-sm text-gray-600 mb-2">{similarJob.recruiter?.company_name || 'Company'}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-primary-600">
                          {similarJob.salary_min && similarJob.salary_max 
                            ? `$${similarJob.salary_min.toLocaleString()}k - $${similarJob.salary_max.toLocaleString()}k`
                            : 'Salary not specified'
                          }
                        </span>
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full capitalize">
                          {similarJob.job_type}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <Briefcase className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">No similar jobs found</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default JobDetails; 