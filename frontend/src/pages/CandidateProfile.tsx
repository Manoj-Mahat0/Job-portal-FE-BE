import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { 
  User, FileText, Video, Download, Upload,
  Save, Edit
} from 'lucide-react';
import Button from '../components/ui/Button';
import { ApiService } from '../api/api';

interface CandidateProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  language?: string;
  address?: string;
  subtitle?: string;
  skills?: string;
  cv?: string;
  video?: string;
  masked_name?: string;
  masked_email?: string;
  masked_phone?: string;
}



const CandidateProfile: React.FC = () => {
  const { candidateId } = useParams<{ candidateId: string }>();
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedCV, setSelectedCV] = useState<File | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    language: '',
    address: '',
    subtitle: '',
    skills: ''
  });
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState(formData.phone || '');
  const [phoneError, setPhoneError] = useState('');

  useEffect(() => {
    if (candidateId && !isNaN(parseInt(candidateId))) {
      loadProfile(parseInt(candidateId));
    }
  }, [candidateId]);

  const loadProfile = async (id: number) => {
    try {
      setLoading(true);
      const response = await ApiService.getCandidateProfile(id);
      setProfile(response.data);
      setFormData({
        name: response.data.name || '',
        email: response.data.email || '',
        phone: response.data.phone || '',
        language: response.data.language || '',
        address: response.data.address || '',
        subtitle: response.data.subtitle || '',
        skills: response.data.skills || ''
      });
      // Set phone and country code based on loaded profile
      setPhone(response.data.phone || '');
      setCountryCode(response.data.phone?.slice(0, 3) || '+91');
    } catch (error) {
      console.error('Failed to load profile:', error);
      // Don't create empty profile, just show error state
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileChange = (field: 'cv' | 'video', file: File | null) => {
    if (field === 'cv') {
      setSelectedCV(file);
    } else {
      setSelectedVideo(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!candidateId || isNaN(parseInt(candidateId))) {
      return;
    }

    setLoading(true);
    try {
      const formDataToSend = new FormData();
      
      // Add text fields
      Object.entries(formData).forEach(([key, value]) => {
        if (value) {
          formDataToSend.append(key, value);
        }
      });

      // Add files
      if (selectedCV) {
        formDataToSend.append('cv', selectedCV);
      }
      if (selectedVideo) {
        formDataToSend.append('video', selectedVideo);
      }

      // On submit, combine for backend:
      const fullPhone = countryCode + phone;
      formDataToSend.append('phone', fullPhone);

      await ApiService.updateCandidateProfile(parseInt(candidateId), formDataToSend);
      
      // Reload profile to get updated data
      await loadProfile(parseInt(candidateId));
      setIsEditing(false);
      setSelectedCV(null);
      setSelectedVideo(null);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (fileType: 'cv' | 'video') => {
    if (profile && profile[fileType]) {
      const link = document.createElement('a');
      link.href = `https://jobsy.systaio.com/${profile[fileType]}`;
      link.download = fileType === 'cv' ? 'CV.pdf' : 'Video.mp4';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-600">Profile not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-r from-primary-500 to-purple-500 rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Candidate Profile</h1>
                <p className="text-gray-600">Manage your personal information and documents</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              
                             <Button
                 onClick={() => setIsEditing(!isEditing)}
                 variant={isEditing ? "outline" : "primary"}
                 className="flex items-center space-x-2"
               >
                {isEditing ? <Save className="w-4 h-4" /> : <Edit className="w-4 h-4" />}
                <span>{isEditing ? 'Save' : 'Edit'}</span>
              </Button>
            </div>
          </div>

          {/* Privacy Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">ℹ</span>
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-900 mb-1">Privacy Notice</h3>
                <p className="text-sm text-blue-700">
                  Your personal information (name, email, phone) will be masked when viewed by recruiters. 
                  Only recruiters with active subscriptions can view your full profile. Your CV and video are 
                  only accessible to recruiters who have applied to your jobs.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <User className="w-5 h-5 mr-2 text-primary-600" />
              Basic Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-50"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-50"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone *</label>
                <div className="flex gap-2">
                  <select
                    className="block w-28 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm focus:ring-blue-500 focus:border-blue-500"
                    value={countryCode}
                    onChange={e => setCountryCode(e.target.value)}
                    disabled={!isEditing}
                    required
                  >
                    <option value="+1">🇺🇸 +1</option>
                    <option value="+91">🇮🇳 +91</option>
                    <option value="+44">🇬🇧 +44</option>
                    {/* Add more countries as needed */}
                  </select>
                  <input
                    type="text"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter 10-digit phone number"
                    value={phone}
                    onChange={e => {
                      const value = e.target.value.replace(/[^0-9]/g, '');
                      if (value.length <= 10) setPhone(value);
                      if (phoneError) setPhoneError('');
                    }}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    disabled={!isEditing}
                    required
                  />
                </div>
                {phoneError && (
                  <div className="text-red-500 text-sm mt-1">{phoneError}</div>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Select your country code and enter a 10-digit phone number.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
                <input
                  type="text"
                  value={formData.language}
                  onChange={(e) => handleInputChange('language', e.target.value)}
                  disabled={!isEditing}
                  placeholder="e.g., English, Spanish, French"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-50"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  disabled={!isEditing}
                  rows={3}
                  placeholder="Enter your full address"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-50"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Professional Subtitle</label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) => handleInputChange('subtitle', e.target.value)}
                  disabled={!isEditing}
                  placeholder="e.g., Full Stack Developer, Marketing Specialist"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-50"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
                <textarea
                  value={formData.skills}
                  onChange={(e) => handleInputChange('skills', e.target.value)}
                  disabled={!isEditing}
                  rows={4}
                  placeholder="Enter your skills (e.g., JavaScript, React, Python, Project Management, Leadership)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-50"
                />
                <p className="text-xs text-gray-500 mt-1">
                  List your technical skills, soft skills, and any certifications. Separate with commas.
                </p>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <FileText className="w-5 h-5 mr-2 text-primary-600" />
              Documents
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* CV Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">CV/Resume (PDF)</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-500 transition-colors">
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => handleFileChange('cv', e.target.files?.[0] || null)}
                    disabled={!isEditing}
                    className="hidden"
                    id="cv-upload"
                  />
                  <label htmlFor="cv-upload" className="cursor-pointer">
                    <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">
                      {selectedCV ? selectedCV.name : 'Click to upload CV'}
                    </p>
                    <p className="text-xs text-gray-500">PDF files only</p>
                  </label>
                </div>
                {profile.cv && (
                  <div className="mt-3 flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-gray-600">CV uploaded</span>
                    <button
                      type="button"
                      onClick={() => handleDownload('cv')}
                      className="text-primary-600 hover:text-primary-700 text-sm"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Video Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Introduction Video (MP4)</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-500 transition-colors">
                  <input
                    type="file"
                    accept=".mp4"
                    onChange={(e) => handleFileChange('video', e.target.files?.[0] || null)}
                    disabled={!isEditing}
                    className="hidden"
                    id="video-upload"
                  />
                  <label htmlFor="video-upload" className="cursor-pointer">
                    <Video className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">
                      {selectedVideo ? selectedVideo.name : 'Click to upload video'}
                    </p>
                    <p className="text-xs text-gray-500">MP4 files only</p>
                  </label>
                </div>
                {profile.video && (
                  <div className="mt-3 flex items-center space-x-2">
                    <Video className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-gray-600">Video uploaded</span>
                    <button
                      type="button"
                      onClick={() => handleDownload('video')}
                      className="text-primary-600 hover:text-primary-700 text-sm"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          {isEditing && (
            <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditing(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-primary-600 hover:bg-primary-700"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Profile
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default CandidateProfile; 