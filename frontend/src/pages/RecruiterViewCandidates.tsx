import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { ApiService } from '../api/api';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  FileText, 
  Video, 
  Eye, 
  ArrowLeft,
  Users,
  Crown,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import HybridVideoPlayer from '../components/HybridVideoPlayer';

interface Candidate {
  id: number;
  name: string;
  email: string;
  phone: string;
  language: string;
  subtitle: string;
  address: string;
  skills: string;
  cv: string;
  video: string;
}

interface SubscriptionInfo {
  candidates_viewed: number;
  remaining_candidates: number;
  plan_name: string;
  is_new_view: boolean;
}

const RecruiterViewCandidates: React.FC = () => {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCandidates();
    const userDataStr = localStorage.getItem('user_data');
    if (userDataStr) {
      setUserData(JSON.parse(userDataStr));
    }
  }, []);

  const loadCandidates = async () => {
    try {
      // For now, we'll load all candidates. In production, you might want to filter by job applications
      const response = await ApiService.getAllCandidates();
      if (response.status === 200) {
        setCandidates(response.data);
      }
    } catch (error) {
      console.error('Error loading candidates:', error);
      setError('Failed to load candidates');
    } finally {
      setLoading(false);
    }
  };

  const handleViewCandidate = async (candidate: Candidate) => {
    if (!userData) {
      console.error('Debug: No user data available');
      alert('Please log in to view candidate profiles');
      return;
    }

    console.log('Debug: Attempting to view candidate:', candidate.id);
    console.log('Debug: User data:', userData);
    console.log('Debug: User ID:', userData.id);

    try {
      setLoading(true);
      console.log('Debug: Making API call to:', `/candidate/recruiter/view/${candidate.id}?recruiter_id=${userData.id}`);
      
      const response = await ApiService.getCandidateProfileForRecruiter(candidate.id, userData.id);
      console.log('Debug: API response:', response);
      console.log('Debug: Response data:', response.data);
      
      if (response.status === 200) {
        setSelectedCandidate(response.data);
        setSubscriptionInfo(response.data.subscription_info);
        setShowProfileModal(true);
        console.log('Debug: Successfully opened candidate profile');
        console.log('Debug: Selected candidate:', response.data);
        console.log('Debug: Subscription info:', response.data.subscription_info);
      }
    } catch (error: any) {
      console.error('Error viewing candidate:', error);
      console.log('Debug: Error response:', error.response);
      console.log('Debug: Error status:', error.response?.status);
      console.log('Debug: Error data:', error.response?.data);
      
      if (error.response?.status === 403) {
        const errorMessage = error.response.data.detail || 'You need an active subscription to view candidate profiles';
        console.log('Debug: 403 error -', errorMessage);
        alert(errorMessage);
      } else if (error.response?.status === 404) {
        console.log('Debug: 404 error - Candidate or recruiter not found');
        alert('Candidate profile not found. Please try again.');
      } else {
        console.log('Debug: Other error -', error.message);
        alert('Error viewing candidate profile. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading candidates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                onClick={() => navigate(-1)}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">View Candidates</h1>
                <p className="text-gray-600">Browse and view candidate profiles</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Crown className="w-5 h-5 text-blue-600" />
              <span className="text-sm text-gray-600">Active Subscription Required</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Candidates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {candidates.map((candidate) => (
            <div key={candidate.id} className="bg-white rounded-lg shadow-lg p-6 border-2 hover:border-blue-500 transition-colors">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{candidate.name}</h3>
                <p className="text-gray-600 text-sm">{candidate.language}</p>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex items-center">
                  <Mail className="w-4 h-4 text-gray-400 mr-3" />
                  <span className="text-sm text-gray-600">{candidate.email}</span>
                </div>
                <div className="flex items-center">
                  <Phone className="w-4 h-4 text-gray-400 mr-3" />
                  <span className="text-sm text-gray-600">{candidate.phone}</span>
                </div>
                {candidate.address && (
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 text-gray-400 mr-3" />
                    <span className="text-sm text-gray-600">{candidate.address}</span>
                  </div>
                )}
                {candidate.subtitle && (
                  <div className="flex items-center">
                    <FileText className="w-4 h-4 text-gray-400 mr-3" />
                    <span className="text-sm text-gray-600">{candidate.subtitle}</span>
                  </div>
                )}
                {(candidate.cv || candidate.video) && (
                  <div className="flex items-center">
                    <div className="flex space-x-2">
                      {candidate.cv && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">CV</span>}
                      {candidate.video && <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Video</span>}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex space-x-2">
                <Button
                  onClick={() => handleViewCandidate(candidate)}
                  size="sm"
                  className="flex-1"
                >
                  View Profile
                </Button>
                
              </div>
            </div>
          ))}
        </div>

        {candidates.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No candidates available</h3>
            <p className="text-gray-600">Check back later for new candidate profiles.</p>
          </div>
        )}
      </div>

      {/* Candidate Profile Modal */}
      {showProfileModal && selectedCandidate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Candidate Profile</h3>
              <Button
                onClick={() => setShowProfileModal(false)}
                variant="outline"
                size="sm"
              >
                Close
              </Button>
            </div>
            
            
            
            <div className="space-y-6">
              {/* View Status */}
              {subscriptionInfo && (
                <div className={`rounded-lg p-4 ${
                  subscriptionInfo.is_new_view 
                    ? 'bg-green-50 border border-green-200' 
                    : 'bg-blue-50 border border-blue-200'
                }`}>
                  <div className="flex items-center space-x-3">
                    {subscriptionInfo.is_new_view ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <Eye className="w-5 h-5 text-blue-600" />
                    )}
                    <div>
                      <h4 className="font-semibold text-gray-900">
                        {subscriptionInfo.is_new_view ? 'New View' : 'Repeat View'}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {subscriptionInfo.is_new_view 
                          ? 'This is your first time viewing this candidate. View count increased.'
                          : 'You have viewed this candidate before. View count unchanged.'
                        }
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Privacy Notice */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                  <div>
                    <h4 className="font-semibold text-yellow-900">Privacy Notice</h4>
                    <p className="text-sm text-yellow-800">
                      Candidate contact information is masked for privacy. Full details are only available to verified recruiters with active subscriptions.
                    </p>
                  </div>
                </div>
              </div>

              {/* Basic Information */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3">Basic Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Name</label>
                    <p className="text-gray-900">{selectedCandidate.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Email</label>
                    <p className="text-gray-900">{selectedCandidate.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Phone</label>
                    <p className="text-gray-900">{selectedCandidate.phone}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Language</label>
                    <p className="text-gray-900">{selectedCandidate.language}</p>
                  </div>
                </div>
              </div>

              {/* Address */}
              {selectedCandidate.address && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Address</h4>
                  <p className="text-gray-900">{selectedCandidate.address}</p>
                </div>
              )}

              {/* Skills */}
              {selectedCandidate.skills && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedCandidate.skills.split(',').map((skill: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                      >
                        {skill.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Subtitle */}
              {selectedCandidate.subtitle && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">About</h4>
                  <p className="text-gray-900">{selectedCandidate.subtitle}</p>
                </div>
              )}

              {/* Files */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3">Documents & Media</h4>
                <div className="space-y-3">
                  {selectedCandidate.cv && (
                    <div className="flex items-center space-x-3">
                      <FileText className="w-5 h-5 text-blue-600" />
                      <span className="text-gray-900">CV Available</span>
                      <Button size="sm" variant="outline">
                        Download CV
                      </Button>
                    </div>
                  )}
                  {selectedCandidate.video && (
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Video className="w-5 h-5 text-blue-600" />
                        <span className="text-gray-900">Video Available</span>
                      </div>
                      <div className="bg-black rounded-lg overflow-hidden">
                        <HybridVideoPlayer
                          videoUrl={
                            selectedCandidate.video.startsWith('http') 
                              ? selectedCandidate.video 
                              : `https://jobsy.systaio.com/${selectedCandidate.video}`
                          }
                          width="100%"
                          height={256}
                          controls={true}
                          showSubtitles={true}
                          showDownloadButton={true}
                          showYouTubeLink={true}
                          onPlay={() => console.log('Video started playing')}
                          onPause={() => console.log('Video paused')}
                          onError={(error) => console.error('Video error:', error)}
                        />
                      </div>
                    </div>
                  )}
                  {!selectedCandidate.cv && !selectedCandidate.video && (
                    <p className="text-gray-500 text-sm">No documents or media available</p>
                  )}
                </div>
              </div>

              {/* Subscription Info */}
              {subscriptionInfo && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-900 mb-3">Subscription Status</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <label className="font-medium text-blue-700">Plan</label>
                      <p className="text-blue-900">{subscriptionInfo.plan_name}</p>
                    </div>
                    <div>
                      <label className="font-medium text-blue-700">Viewed</label>
                      <p className="text-blue-900">{subscriptionInfo.candidates_viewed} candidates</p>
                    </div>
                    <div>
                      <label className="font-medium text-blue-700">Remaining</label>
                      <p className="text-blue-900">{subscriptionInfo.remaining_candidates} candidates</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-4">
                <Button
                  onClick={async () => {
                    if (!userData) return;
                    try {
                      const notes = prompt('Add notes about this candidate (optional):');
                      const response = await ApiService.quickShortlistCandidate(
                        selectedCandidate.id,
                        userData.id,
                        undefined, // jobId - can be added later
                        notes || undefined
                      );
                      if (response.status === 200) {
                        alert('Candidate added to shortlist successfully!');
                        setShowProfileModal(false);
                      }
                    } catch (error: any) {
                      if (error.response?.status === 400) {
                        alert(error.response.data.detail || 'Failed to add to shortlist');
                      } else {
                        alert('Error adding candidate to shortlist. Please try again.');
                      }
                    }
                  }}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Add to Shortlist
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate('/recruiter/shortlisted-candidates')}
                  className="flex-1"
                >
                  <Users className="w-4 h-4 mr-2" />
                  View Shortlisted
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterViewCandidates; 