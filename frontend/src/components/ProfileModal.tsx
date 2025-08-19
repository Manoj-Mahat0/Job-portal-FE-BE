import React, { useState, useRef, useEffect } from 'react';
import { X, User, Mail, Building, Phone, MapPin, Calendar, Shield, Upload, Edit, Save, FileText, Video, Languages, Briefcase, Download } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';
import { ApiService } from '../api/api';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userData: any;
  userType: 'recruiter' | 'candidate' | 'admin';
  onProfileUpdate?: (updatedData: any) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, userData, userType, onProfileUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    language: '',
    address: '',
    subtitle: '',
    skills: ''
  });
  const [phoneError, setPhoneError] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Update form data when userData changes
  useEffect(() => {
    if (userData) {
      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone ? userData.phone.slice(-10) : '',
        language: userData.language || '',
        address: userData.address || '',
        subtitle: userData.subtitle || '',
        skills: userData.skills || ''
      });
    }
  }, [userData]);

  if (!isOpen) return null;

  // Check if userData is valid
  if (!userData || !userData.id) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <X className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error</h3>
            <p className="text-gray-600 mb-4">User data is not properly loaded. Please refresh the page and try again.</p>
            <Button onClick={onClose} className="w-full">
              Close
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not specified';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getUserTypeLabel = () => {
    switch (userType) {
      case 'recruiter':
        return 'Recruiter';
      case 'candidate':
        return 'Candidate';
      case 'admin':
        return 'Administrator';
      default:
        return 'User';
    }
  };

  const getUserTypeIcon = () => {
    switch (userType) {
      case 'recruiter':
        return <Building className="w-5 h-5" />;
      case 'candidate':
        return <User className="w-5 h-5" />;
      case 'admin':
        return <Shield className="w-5 h-5" />;
      default:
        return <User className="w-5 h-5" />;
    }
  };

  const handleInputChange = (field: string, value: string) => {
    if (field === 'phone') {
      // Allow only digits
      const digitsOnly = value.replace(/\D/g, '');
      if (digitsOnly.length > 10) return; // Prevent more than 10 digits
      setFormData(prev => ({
        ...prev,
        [field]: digitsOnly
      }));
      // Validate phone number
      if (digitsOnly.length !== 10 && digitsOnly.length !== 0) {
        setPhoneError('Phone number must be exactly 10 digits');
      } else {
        setPhoneError('');
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleSaveProfile = async () => {
    if (userType === 'candidate' && phoneError) {
      alert('Please enter a valid 10-digit phone number.');
      return;
    }
    try {
      if (!userData || !userData.id) {
        alert('User data is not properly loaded. Please refresh the page and try again.');
        return;
      }

      if (userType === 'candidate' && userData?.id) {
        // Create FormData for file upload
        const formDataToSend = new FormData();
        
        // Add text fields
        Object.keys(formData).forEach(key => {
          if (formData[key as keyof typeof formData]) {
            formDataToSend.append(key, formData[key as keyof typeof formData]);
          }
        });
        
        // Debug log: print all FormData entries
        for (let pair of formDataToSend.entries()) {
          console.log('FormData:', pair[0], pair[1]);
        }
        
        // Update profile via API
        const response = await ApiService.updateCandidateProfile(userData.id, formDataToSend);
        
        if (response.data) {
          // Update local user data
          const updatedUserData = { ...userData, ...response.data };
          localStorage.setItem('user_data', JSON.stringify(updatedUserData));
          
          // Notify parent component
          if (onProfileUpdate) {
            onProfileUpdate(updatedUserData);
          }
          
          setIsEditing(false);
          alert('Profile updated successfully!');
        }
      }
    } catch (error: any) {
      console.error('Failed to save profile:', error);
      alert(error.response?.data?.detail || 'Failed to update profile. Please try again.');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, fileType: 'cv' | 'video') => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!userData || !userData.id) {
      alert('User data is not properly loaded. Please refresh the page and try again.');
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);

      // Create FormData for file upload
      const formDataToSend = new FormData();
      formDataToSend.append(fileType, file);

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);
      
      // Upload file via API
      const response = await ApiService.updateCandidateProfile(userData.id, formDataToSend);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.data) {
        // Update local user data
        const updatedUserData = { ...userData, ...response.data };
        localStorage.setItem('user_data', JSON.stringify(updatedUserData));
        
        // Notify parent component
        if (onProfileUpdate) {
          onProfileUpdate(updatedUserData);
        }
        
        alert(`${fileType.toUpperCase()} uploaded successfully!`);
      }

      // Reset file input
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (videoInputRef.current) videoInputRef.current.value = '';

    } catch (error: any) {
      console.error(`Failed to upload ${fileType}:`, error);
      alert(error.response?.data?.detail || `Failed to upload ${fileType}. Please try again.`);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDownload = (fileType: 'cv' | 'video') => {
    if (userData && userData[fileType]) {
      const link = document.createElement('a');
      link.href = `https://jobsy.systaio.com/${userData[fileType]}`;
      link.download = fileType === 'cv' ? 'CV.pdf' : 'Video.mp4';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const getFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Helper to display only last 10 digits of phone
  const displayPhone = formData.phone ? formData.phone.slice(-10) : '';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
              {getUserTypeIcon()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {isEditing ? 'Edit Profile' : 'Profile Details'}
              </h2>
              <p className="text-sm text-gray-600">{getUserTypeLabel()} Profile</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {userType === 'candidate' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
                className="flex items-center space-x-2"
              >
                {isEditing ? <Save className="w-4 h-4" /> : <Edit className="w-4 h-4" />}
                <span>{isEditing ? 'Save' : 'Edit'}</span>
              </Button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {userType === 'candidate' ? (
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="Full Name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  disabled={!isEditing}
                  icon={<User className="w-5 h-5" />}
                />
                
                <Input
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  disabled={!isEditing}
                  icon={<Mail className="w-5 h-5" />}
                />
                
                <Input
                  label="Phone"
                  type="tel"
                  value={displayPhone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  disabled={!isEditing}
                  icon={<Phone className="w-5 h-5" />}
                />
                {isEditing && phoneError && (
                  <p className="text-xs text-red-600 mt-1">{phoneError}</p>
                )}
                
                <Input
                  label="Language"
                  type="text"
                  value={formData.language}
                  onChange={(e) => handleInputChange('language', e.target.value)}
                  disabled={!isEditing}
                  icon={<Languages className="w-5 h-5" />}
                />
                
                <div className="md:col-span-2">
                  <Input
                    label="Address"
                    type="text"
                    value={formData.address || ''}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    disabled={!isEditing}
                    icon={<MapPin className="w-5 h-5" />}
                  />
                </div>
                
                <div className="md:col-span-2">
                  <Input
                    label="Professional Subtitle"
                    type="text"
                    value={formData.subtitle}
                    onChange={(e) => handleInputChange('subtitle', e.target.value)}
                    disabled={!isEditing}
                    icon={<Briefcase className="w-5 h-5" />}
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
                  <textarea
                    value={formData.skills}
                    onChange={(e) => handleInputChange('skills', e.target.value)}
                    disabled={!isEditing}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
                    placeholder="Enter your skills (e.g., Spanish, English, French)"
                  />
                </div>
              </div>

              {/* Documents */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <FileText className="w-5 h-5 mr-2" />
                  Documents
                </h3>
                
                {/* CV Upload */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">CV/Resume</h4>
                    {userData.cv && (
                      <a
                        href={`https://jobsy.systaio.com/${userData.cv}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 text-sm flex items-center underline"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        View CV
                      </a>
                    )}
                  </div>
                  {userData.cv ? (
                    <div className="flex flex-col space-y-2 text-sm text-gray-600 mb-3">
                      <FileText className="w-4 h-4 text-green-600" />
                      <span>CV uploaded: {userData.cv.split('/').pop()}</span>
                      {/* CV Preview */}
                      <div className="mb-3">
                        <h4 className="font-medium text-gray-900">CV Preview</h4>
                        <embed
                          src={`https://jobsy.systaio.com/${userData.cv}`}
                          type="application/pdf"
                          width="100%"
                          height="500px"
                          className="rounded border"
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 mb-3">No CV uploaded yet</p>
                  )}
                  {isEditing && (
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf"
                        onChange={(e) => handleFileUpload(e, 'cv')}
                        className="hidden"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="flex items-center space-x-2"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Upload CV</span>
                      </Button>
                    </div>
                  )}
                </div>

                {/* Video Upload */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">Introduction Video</h4>
                    {userData.video && (
                      <button
                        onClick={() => handleDownload('video')}
                        className="text-blue-600 hover:text-blue-700 text-sm flex items-center"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Download
                      </button>
                    )}
                  </div>
                  {userData.video ? (
                    <div className="flex flex-col space-y-2 text-sm text-gray-600 mb-3">
                      <Video className="w-4 h-4 text-green-600" />
                      <span>Video uploaded: {userData.video.split('/').pop()}</span>
                      {/* Video Preview */}
                      <div className="mb-3">
                        <h4 className="font-medium text-gray-900">Video Preview</h4>
                        <video
                          controls
                          width="100%"
                          style={{ maxWidth: 400, marginTop: 8 }}
                          src={`https://jobsy.systaio.com/${userData.video}`}
                        >
                          Your browser does not support the video tag.
                        </video>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 mb-3">No video uploaded yet</p>
                  )}
                  {isEditing && (
                    <div className="space-y-3">
                      {/* YouTube URL Input */}
                      <div>
                        
                        <p className="text-xs text-gray-500 mt-1">
                          Paste a YouTube URL to use YouTube's subtitle/transcript features
                        </p>
                      </div>
                      {/* File Upload */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Or Upload Video File
                        </label>
                        <input
                          ref={videoInputRef}
                          type="file"
                          accept=".mp4,.avi,.mov"
                          onChange={(e) => handleFileUpload(e, 'video')}
                          className="hidden"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => videoInputRef.current?.click()}
                          disabled={isUploading}
                          className="flex items-center space-x-2"
                        >
                          <Upload className="w-4 h-4" />
                          <span>Upload Video</span>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Upload Progress */}
              {isUploading && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-blue-900">Uploading...</span>
                    <span className="text-sm text-blue-600">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {/* Save Button */}
              {isEditing && (
                <div className="flex justify-end space-x-3">
                  <Button
                    variant="outline"
                    onClick={() => setIsEditing(false)}
                    disabled={isUploading}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveProfile}
                    disabled={isUploading}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Profile Management</h3>
              <p className="text-gray-600">Profile editing is currently only available for candidates.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
