import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, CheckCircle, Phone, Mail, FileText, Play, Eye, Edit, Trash2, MessageCircle, Calendar, MapPin, Languages, Star } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { ApiService } from '../api/api';

interface ShortlistedCandidate {
  id: number;
  candidate: {
    id: number;
    name: string;
    email: string;
    phone: string;
    language: string;
    address: string | null;
    skills: string | null;
    subtitle: string | null;
    cv: string | null;
    video: string | null;
    created_at: string | null;
  };
  job: {
    id: number;
    title: string;
    company: string;
  } | null;
  notes: string | null;
  shortlisted_at: string;
  status: string;
}

const ShortlistedCandidates: React.FC = () => {
  const navigate = useNavigate();
  const [shortlistedCandidates, setShortlistedCandidates] = useState<ShortlistedCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [stats, setStats] = useState<any>(null);
  const [rejectingCandidate, setRejectingCandidate] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [updatingStatus, setUpdatingStatus] = useState<number | null>(null);
  const [newStatus, setNewStatus] = useState<string>('');
  const [statusNotes, setStatusNotes] = useState<string>('');

  useEffect(() => {
    // Check if user is logged in as a recruiter
    const userType = localStorage.getItem('user_type');
    const userToken = localStorage.getItem('user_token');
    
    if (!userType || !userToken) {
      navigate('/login');
      return;
    }
    
    if (userType !== 'recruiter') {
      navigate('/login');
      return;
    }
    
    const userDataStr = localStorage.getItem('user_data');
    if (userDataStr && userDataStr !== '{}') {
      try {
        const data = JSON.parse(userDataStr);
        loadShortlistedCandidates(data.id);
        loadStats(data.id);
      } catch (error) {
        console.error('Error parsing user data:', error);
        navigate('/login');
      }
    } else {
      navigate('/login');
    }
  }, [selectedStatus, navigate]);

  // Debug modal state changes
  useEffect(() => {
    console.log('Modal state changed:', { updatingStatus, newStatus, statusNotes });
  }, [updatingStatus, newStatus, statusNotes]);

  const loadShortlistedCandidates = async (recruiterId: number) => {
    try {
      setLoading(true);
      const status = selectedStatus === 'all' ? undefined : selectedStatus;
      const response = await ApiService.getRecruiterShortlist(recruiterId, status);
      setShortlistedCandidates(response.data);
    } catch (error) {
      console.error('Failed to load shortlisted candidates:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async (recruiterId: number) => {
    try {
      const response = await ApiService.getShortlistStats(recruiterId);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load shortlist stats:', error);
    }
  };

  const syncShortlistedApplications = async () => {
    try {
      const response = await ApiService.syncShortlistedApplications();
      console.log('Sync response:', response.data);
      
      // Reload data after sync
      const userDataStr = localStorage.getItem('user_data');
      if (userDataStr && userDataStr !== '{}') {
        const data = JSON.parse(userDataStr);
        loadShortlistedCandidates(data.id);
        loadStats(data.id);
      }
    } catch (error) {
      console.error('Failed to sync shortlisted applications:', error);
    }
  };

  const updateStatus = async (shortlistId: number, newStatus: string, notes?: string) => {
    try {
      console.log('Updating status:', { shortlistId, newStatus, notes });
      await ApiService.updateShortlistStatus(shortlistId, newStatus, notes || undefined);
      console.log('Status updated successfully');
      // Reload the list
      const userDataStr = localStorage.getItem('user_data');
      if (userDataStr && userDataStr !== '{}') {
        const data = JSON.parse(userDataStr);
        loadShortlistedCandidates(data.id);
        loadStats(data.id);
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const removeFromShortlist = async (shortlistId: number) => {
    try {
      console.log('Attempting to remove shortlist ID:', shortlistId);
      console.log('Current candidates before removal:', shortlistedCandidates.length);
      
      // Check authentication token
      const token = localStorage.getItem('recruiter_token');
      console.log('Authentication token exists:', !!token);
      
      // Use a more user-friendly confirmation
      if (window.confirm('Are you sure you want to remove this candidate from the shortlist? This action cannot be undone.')) {
        console.log('User confirmed removal, calling API...');
        
        // Call the API to remove from database
        const response = await ApiService.removeFromShortlist(shortlistId);
        console.log('Remove API response:', response);
        console.log('Response status:', response.status);
        console.log('Response data:', response.data);
        
        // Check if the API call was successful (DELETE usually returns 204)
        if (response.status === 200 || response.status === 204) {
          console.log('API call successful, updating local state...');
          
          // Remove from local state immediately for better UX
          setShortlistedCandidates(prev => {
            console.log('Previous candidates:', prev.length);
            const filtered = prev.filter(candidate => candidate.id !== shortlistId);
            console.log('Filtered candidates:', filtered.length);
            return filtered;
          });
          
          // Reload stats
          const userDataStr = localStorage.getItem('user_data');
          if (userDataStr && userDataStr !== '{}') {
            const data = JSON.parse(userDataStr);
            loadStats(data.id);
          }
          
          // Show success message
          alert('Candidate removed from shortlist successfully!');
        } else {
          console.log('API returned unexpected status:', response.status);
          throw new Error(`API returned status: ${response.status}`);
        }
      } else {
        console.log('User cancelled removal');
      }
    } catch (error) {
      console.error('Failed to remove from shortlist:', error);
      console.error('Full error object:', error);
      
      // Show more specific error message
      if (error.response) {
        console.error('Error response:', error.response);
        console.error('Error response data:', error.response.data);
        console.error('Error response status:', error.response.status);
        alert(`Failed to remove candidate: ${error.response.data?.detail || error.response.statusText || 'Unknown error'}`);
      } else if (error.request) {
        console.error('Error request:', error.request);
        alert('Failed to remove candidate: No response from server');
      } else {
        console.error('Error message:', error.message);
        alert(`Failed to remove candidate: ${error.message}`);
      }
      
      // If API failed, reload the list to ensure consistency
      const userDataStr = localStorage.getItem('user_data');
      if (userDataStr && userDataStr !== '{}') {
        const data = JSON.parse(userDataStr);
        loadShortlistedCandidates(data.id);
      }
    }
  };

  const rejectCandidate = async (shortlistId: number, reason?: string) => {
    try {
      await ApiService.rejectCandidate(shortlistId, reason || '');
        // Reload the list
        const userDataStr = localStorage.getItem('user_data');
        if (userDataStr && userDataStr !== '{}') {
          const data = JSON.parse(userDataStr);
          loadShortlistedCandidates(data.id);
          loadStats(data.id);
        }
      // Reset rejection state
      setRejectingCandidate(null);
      setRejectionReason('');
      } catch (error) {
      console.error('Failed to reject candidate:', error);
    }
  };

  const handleRejectClick = (shortlistId: number) => {
    setRejectingCandidate(shortlistId);
    setRejectionReason('');
  };

  const handleRejectSubmit = () => {
    if (rejectingCandidate) {
      rejectCandidate(rejectingCandidate, rejectionReason);
    }
  };

  const handleRejectCancel = () => {
    setRejectingCandidate(null);
    setRejectionReason('');
  };

  const handleStatusUpdateClick = (shortlistId: number) => {
    setUpdatingStatus(shortlistId);
    setNewStatus('');
    setStatusNotes('');
  };

  const handleStatusUpdateSubmit = () => {
    console.log('Status update submit:', { updatingStatus, newStatus, statusNotes });
    if (updatingStatus && newStatus) {
      updateStatus(updatingStatus, newStatus, statusNotes || undefined);
      setUpdatingStatus(null);
      setNewStatus('');
      setStatusNotes('');
    } else {
      console.log('Missing required data for status update');
    }
  };

  const handleStatusUpdateCancel = () => {
    setUpdatingStatus(null);
    setNewStatus('');
    setStatusNotes('');
  };

  // Parse notes to create progress timeline
  const parseProgressTimeline = (notes: string | null) => {
    console.log('Parsing notes:', notes);
    if (!notes) return [];
    
    interface TimelineItem {
      type: 'status_change' | 'rejection' | 'synced';
      timestamp: string;
      status: string;
      notes: string;
      date: Date;
    }
    
    const timeline: TimelineItem[] = [];
    const lines = notes.split('\n');
    console.log('Split lines:', lines);
    
    for (const line of lines) {
      console.log('Processing line:', line);
      if (line.includes('Status changed to') || line.includes('Rejected on') || line.includes('Synced from')) {
        const timestampMatch = line.match(/\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2})\]/);
        const statusMatch = line.match(/Status changed to (\w+): (.+)/);
        const rejectionMatch = line.match(/Rejected on (\d{4}-\d{2}-\d{2} \d{2}:\d{2}): (.+)/);
        const syncedMatch = line.match(/Synced from (.+)/);
        
        console.log('Matches:', { timestampMatch, statusMatch, rejectionMatch, syncedMatch });
        
        if (timestampMatch && statusMatch) {
          timeline.push({
            type: 'status_change',
            timestamp: timestampMatch[1],
            status: statusMatch[1],
            notes: statusMatch[2],
            date: new Date(timestampMatch[1].replace(' ', 'T'))
          });
        } else if (rejectionMatch) {
          timeline.push({
            type: 'rejection',
            timestamp: rejectionMatch[1],
            status: 'rejected',
            notes: rejectionMatch[2],
            date: new Date(rejectionMatch[1].replace(' ', 'T'))
          });
        } else if (syncedMatch) {
          timeline.push({
            type: 'synced',
            timestamp: 'Initial',
            status: 'active',
            notes: syncedMatch[1],
            date: new Date(0)
          });
        }
      }
    }
    
    console.log('Final timeline:', timeline);
    // Sort by date (oldest first)
    return timeline.sort((a, b) => a.date.getTime() - b.date.getTime());
  };

  const formatTimelineDate = (dateString: string) => {
    if (dateString === 'Initial') return 'Initial';
    try {
      const date = new Date(dateString.replace(' ', 'T'));
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'contacted':
        return 'bg-yellow-100 text-yellow-800';
      case 'interviewed':
        return 'bg-purple-100 text-purple-800';
      case 'hired':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <Star className="w-4 h-4" />;
      case 'contacted':
        return <MessageCircle className="w-4 h-4" />;
      case 'interviewed':
        return <Calendar className="w-4 h-4" />;
      case 'hired':
        return <CheckCircle className="w-4 h-4" />;
      case 'rejected':
        return <Trash2 className="w-4 h-4" />;
      default:
        return <Star className="w-4 h-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Calculate progress percentage based on current status
  const calculateProgressPercentage = (currentStatus: string, timelineItems: any[]) => {
    console.log('Calculating progress for status:', currentStatus, 'timeline items:', timelineItems);
    const statusOrder = ['active', 'contacted', 'interviewed', 'hired'];
    const currentIndex = statusOrder.indexOf(currentStatus);
    
    if (currentIndex === -1) {
      // If status is not in the normal flow (like rejected), show based on timeline length
      const percentage = Math.min(100, (timelineItems.length / 6) * 100);
      console.log('Status not in normal flow, percentage:', percentage);
      return percentage;
    }
    
    // Calculate progress based on current status position
    const percentage = Math.min(100, ((currentIndex + 1) / statusOrder.length) * 100);
    console.log('Status in normal flow, percentage:', percentage);
    return percentage;
  };

  // Generate subtitle content for video player
  const generateSubtitleContent = (candidate: any) => {
    console.log('Generating subtitle for candidate:', candidate);
    console.log('Subtitle field:', candidate.subtitle);
    console.log('Skills field:', candidate.skills);
    console.log('Name field:', candidate.name);
    console.log('Language field:', candidate.language);
    
    if (candidate.subtitle && candidate.subtitle.trim() !== '') {
      return candidate.subtitle;
    } else if (candidate.skills && candidate.skills.trim() !== '') {
      return `Skills: ${candidate.skills}`;
    } else {
      return `${candidate.name} - ${candidate.language} speaker`;
    }
  };

  // Load existing transcription from localStorage
  const loadExistingTranscription = (candidateId: number) => {
    const transcriptionKey = `transcription_${candidateId}`;
    const existingTranscription = localStorage.getItem(transcriptionKey);
    
    if (existingTranscription) {
      console.log('Loading existing transcription for candidate:', candidateId);
      const subtitleElement = document.getElementById(`subtitle-text-${candidateId}`);
      if (subtitleElement) {
        subtitleElement.innerHTML = existingTranscription;
      }
      return existingTranscription;
    }
    return null;
  };

  // Validate video file before transcription
  const validateVideoFile = async (videoUrl: string): Promise<{ isValid: boolean; error?: string; details?: any }> => {
    try {
      console.log('Validating video file:', videoUrl);
      
      const response = await fetch(videoUrl);
      if (!response.ok) {
        return { 
          isValid: false, 
          error: `Failed to fetch video: ${response.status} ${response.statusText}` 
        };
      }

      const contentType = response.headers.get('content-type');
      const contentLength = response.headers.get('content-length');
      
      console.log('Video validation details:', {
        contentType,
        contentLength,
        status: response.status,
        statusText: response.statusText
      });

      // Check if it's a video file
      if (!contentType || !contentType.includes('video')) {
        return { 
          isValid: false, 
          error: `Invalid content type: ${contentType}. Expected video/*`,
          details: { contentType, contentLength }
        };
      }

      // Check file size
      if (contentLength) {
        const sizeInBytes = parseInt(contentLength);
        if (sizeInBytes === 0) {
          return { 
            isValid: false, 
            error: 'Video file is empty (0 bytes)',
            details: { contentType, contentLength }
          };
        }
        if (sizeInBytes < 1000) {
          console.warn('Warning: Video file is very small, may not contain audio');
        }
      }

      // Try to create a blob to check if it's readable
      const blob = await response.blob();
      console.log('Video blob details:', {
        size: blob.size,
        type: blob.type
      });

      if (blob.size === 0) {
        return { 
          isValid: false, 
          error: 'Video blob is empty',
          details: { contentType, contentLength, blobSize: blob.size }
        };
      }

      return { 
        isValid: true, 
        details: { 
          contentType, 
          contentLength, 
          blobSize: blob.size,
          blobType: blob.type 
        }
      };

    } catch (error) {
      console.error('Video validation error:', error);
      return { 
        isValid: false, 
        error: `Validation failed: ${error.message}`,
        details: { error: error.toString() }
      };
    }
  };

  // AssemblyAI Transcription Service
  const generateTranscriptionSubtitles = async (videoUrl: string, candidateId: number) => {
    try {
      console.log('Starting transcription for video:', videoUrl);
      
      // Show loading state
      const subtitleElement = document.getElementById(`subtitle-text-${candidateId}`);
      if (subtitleElement) {
        subtitleElement.innerHTML = '<div class="flex items-center justify-center space-x-2"><div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div><span>Generating subtitles...</span></div>';
      }

      // AssemblyAI API configuration
      const baseUrl = "https://api.assemblyai.com";
      const headers = {
        "authorization": "2a747067b11f4b009a3c732fd8a7c479"
      };

      // First, fetch the video file and check if it's valid
      console.log('Fetching video from:', videoUrl);
      const uploadResponse = await fetch(videoUrl);
      
      if (!uploadResponse.ok) {
        throw new Error(`Failed to fetch video: ${uploadResponse.status} ${uploadResponse.statusText}`);
      }

      const contentType = uploadResponse.headers.get('content-type');
      console.log('Video content type:', contentType);
      
      if (!contentType || !contentType.includes('video')) {
        console.warn('Warning: File may not be a valid video. Content-Type:', contentType);
      }

      const videoBlob = await uploadResponse.blob();
      console.log('Video blob size:', videoBlob.size, 'bytes');
      console.log('Video blob type:', videoBlob.type);
      
      if (videoBlob.size === 0) {
        throw new Error('Video file is empty (0 bytes)');
      }

      if (videoBlob.size < 1000) {
        console.warn('Warning: Video file is very small, may not contain audio');
      }

      // Create FormData with proper file information
      const formData = new FormData();
      const fileName = `video_${candidateId}_${Date.now()}.mp4`;
      formData.append('file', videoBlob, fileName);

      console.log('Uploading to AssemblyAI with filename:', fileName);
      
      const uploadResult = await fetch(baseUrl + "/v2/upload", {
        method: "POST",
        headers: headers,
        body: formData
      });

      if (!uploadResult.ok) {
        const errorText = await uploadResult.text();
        console.error('Upload response:', uploadResult.status, uploadResult.statusText);
        console.error('Upload error details:', errorText);
        throw new Error(`Upload failed: ${uploadResult.status} ${uploadResult.statusText}`);
      }

      const uploadData = await uploadResult.json();
      const audioUrl = uploadData.upload_url;
      console.log('Video uploaded to AssemblyAI:', audioUrl);

      // Start transcription with better configuration
      const transcriptData = {
        audio_url: audioUrl,
        speech_model: "universal",
        language_code: "en", // Specify language for better accuracy
        punctuate: true,     // Add punctuation
        format_text: true    // Format text properly
      };

      console.log('Starting transcription with config:', transcriptData);

      const transcriptResponse = await fetch(baseUrl + "/v2/transcript", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(transcriptData)
      });

      if (!transcriptResponse.ok) {
        const errorText = await transcriptResponse.text();
        console.error('Transcription response:', transcriptResponse.status, transcriptResponse.statusText);
        console.error('Transcription error details:', errorText);
        throw new Error(`Transcription request failed: ${transcriptResponse.status} ${transcriptResponse.statusText}`);
      }

      const transcriptResult = await transcriptResponse.json();
      const transcriptId = transcriptResult.id;
      console.log('Transcription started with ID:', transcriptId);

      // Poll for completion
      const pollingEndpoint = baseUrl + "/v2/transcript/" + transcriptId;
      let attempts = 0;
      const maxAttempts = 60; // 5 minutes max

      while (attempts < maxAttempts) {
        const statusResponse = await fetch(pollingEndpoint, { headers });
        const statusResult = await statusResponse.json();

        console.log(`Polling attempt ${attempts + 1}: Status = ${statusResult.status}`);

        if (statusResult.status === 'completed') {
          const transcriptText = statusResult.text;
          console.log('Transcription completed:', transcriptText);
          
          // Update subtitle display
          if (subtitleElement) {
            subtitleElement.innerHTML = transcriptText || 'No speech detected';
          }
          
          // Store transcription in localStorage for future use
          const transcriptionKey = `transcription_${candidateId}`;
          localStorage.setItem(transcriptionKey, transcriptText);
          
          return transcriptText;
        } else if (statusResult.status === 'error') {
          console.error('Transcription error details:', statusResult);
          throw new Error(`Transcription failed: ${statusResult.error}`);
        }

        // Wait 3 seconds before next poll
        await new Promise(resolve => setTimeout(resolve, 3000));
        attempts++;
        
        // Update loading message
        if (subtitleElement) {
          subtitleElement.innerHTML = `<div class="flex items-center justify-center space-x-2"><div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div><span>Processing audio... (${attempts}/${maxAttempts})</span></div>`;
        }
      }

      throw new Error('Transcription timed out');
    } catch (error) {
      console.error('Transcription error:', error);
      
      // Show error state with more details
      const subtitleElement = document.getElementById(`subtitle-text-${candidateId}`);
      if (subtitleElement) {
        subtitleElement.innerHTML = `<div class="text-red-300 text-center">
          <div class="font-bold">Transcription failed</div>
          <div class="text-xs mt-1">${error.message}</div>
          <div class="text-xs mt-1">Check if video contains audio</div>
        </div>`;
      }
      
      return null;
    }
  };

  // Check if user is authenticated as a recruiter
  const userType = localStorage.getItem('user_type');
  const userToken = localStorage.getItem('user_token');
  
  if (!userType || !userToken || userType !== 'recruiter') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-600 mb-4">You must be logged in as a recruiter to view this page.</p>
          <Button onClick={() => navigate('/recruiter/login')} className="bg-blue-600 hover:bg-blue-700">
            Go to Recruiter Login
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading shortlisted candidates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/recruiter/dashboard')}
                className="flex items-center space-x-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Shortlisted Candidates</h1>
                <p className="text-sm text-gray-600">Manage your shortlisted candidate profiles</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
            <Card className="p-6 text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.stats.total_shortlisted}</div>
              <div className="text-sm text-gray-600">Total Shortlisted</div>
            </Card>
            <Card className="p-6 text-center">
              <div className="text-2xl font-bold text-green-600">{stats.stats.active_shortlisted}</div>
              <div className="text-sm text-gray-600">Active</div>
            </Card>
            <Card className="p-6 text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.stats.contacted}</div>
              <div className="text-sm text-gray-600">Contacted</div>
            </Card>
            <Card className="p-6 text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.stats.interviewed}</div>
              <div className="text-sm text-gray-600">Interviewed</div>
            </Card>
            <Card className="p-6 text-center">
              <div className="text-2xl font-bold text-emerald-600">{stats.stats.hired}</div>
              <div className="text-sm text-gray-600">Hired</div>
            </Card>
            <Card className="p-6 text-center">
              <div className="text-2xl font-bold text-red-600">{stats.stats.rejected}</div>
              <div className="text-sm text-gray-600">Rejected</div>
            </Card>
          </div>
        )}

        {/* Sync Button */}
        <div className="mb-6 flex justify-center">
          <Button
            onClick={syncShortlistedApplications}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Sync Shortlisted Applications
          </Button>
        </div>


        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex items-center space-x-4">
            <label className="text-sm font-medium text-gray-700">Filter by Status:</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="contacted">Contacted</option>
              <option value="interviewed">Interviewed</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Shortlisted Candidates List */}
        {shortlistedCandidates.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No shortlisted candidates</h3>
            <p className="text-gray-600 mb-6">
              {selectedStatus === 'all' 
                ? "You haven't shortlisted any candidates yet. Start browsing candidates to build your shortlist."
                : `No candidates with status "${selectedStatus}" found.`
              }
            </p>
            <Button
              onClick={() => navigate('/recruiter/view-candidates')}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Users className="w-4 h-4 mr-2" />
              Browse Candidates
            </Button>
          </Card>
        ) : (
          <div className="space-y-6">
            {shortlistedCandidates.map((item) => (
              <Card key={item.id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-4">
                      <h3 className="text-xl font-semibold text-gray-900">{item.candidate.name}</h3>
                      <Badge className={getStatusColor(item.status)}>
                        <div className="flex items-center space-x-1">
                          {getStatusIcon(item.status)}
                          <span className="capitalize">{item.status}</span>
                        </div>
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Mail className="w-4 h-4" />
                          <span>{item.candidate.email}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Phone className="w-4 h-4" />
                          <span>{item.candidate.phone}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Languages className="w-4 h-4" />
                          <span>{item.candidate.language}</span>
                        </div>
                        {item.candidate.address && (
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <MapPin className="w-4 h-4" />
                            <span>{item.candidate.address}</span>
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        {item.job && (
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <MapPin className="w-4 h-4" />
                            <span>{item.job.title} at {item.job.company}</span>
                          </div>
                        )}
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Calendar className="w-4 h-4" />
                          <span>Shortlisted: {formatDate(item.shortlisted_at)}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <Calendar className="w-4 h-4" />
                          <span>Created: {item.candidate.created_at ? formatDate(item.candidate.created_at) : 'N/A'}</span>
                        </div>
                        {item.candidate.skills && (
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <Star className="w-4 h-4" />
                            <span>{item.candidate.skills}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Progress Timeline */}
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-sm font-medium text-gray-700">Candidate Progress</h4>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${getStatusColor(item.status)}`}>
                          Current: {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                        </span>
                      </div>
                      
                      {item.notes ? (
                        <div className="relative">
                          {/* Progress Bar */}
                          <div className="absolute top-8 left-0 right-0 h-1 bg-gray-200 rounded-full">
                            <div 
                              className="h-1 bg-blue-500 rounded-full transition-all duration-300"
                              style={{ 
                                width: `${calculateProgressPercentage(item.status, parseProgressTimeline(item.notes))}%` 
                              }}
                            ></div>
                          </div>
                          
                          {/* Progress Steps */}
                          <div className="relative flex justify-between px-4">
                            {parseProgressTimeline(item.notes).map((timelineItem, index) => (
                              <div key={index} className="flex flex-col items-center relative z-10">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-3 ${
                                  timelineItem.type === 'rejection' ? 'bg-red-500' :
                                  timelineItem.type === 'synced' ? 'bg-blue-500' :
                                  'bg-green-500'
                                }`}>
                                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                </div>
                                <div className="text-center max-w-20">
                                  <div className="text-xs text-gray-500 mb-1 font-medium">
                                    {formatTimelineDate(timelineItem.timestamp)}
                                  </div>
                                  <div className={`text-xs font-medium px-2 py-1 rounded-full mb-1 ${
                                    timelineItem.type === 'rejection' ? 'bg-red-100 text-red-800' :
                                    timelineItem.type === 'synced' ? 'bg-blue-100 text-blue-800' :
                                    getStatusColor(timelineItem.status)
                                  }`}>
                                    {timelineItem.status.charAt(0).toUpperCase() + timelineItem.status.slice(1)}
                                  </div>
                                  {timelineItem.notes && (
                                    <div className="text-xs text-gray-600 truncate" title={timelineItem.notes}>
                                      {timelineItem.notes}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <div className="text-gray-400 mb-2">
                            <svg className="w-8 h-8 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                          </div>
                          <p className="text-sm text-gray-500">No progress updates yet</p>
                          <p className="text-xs text-gray-400 mt-1">Update the status to see progress timeline</p>
                        </div>
                      )}
                    </div>

                    {item.candidate.subtitle && (
                      <div className="bg-blue-50 rounded-lg p-3 mb-4">
                        <p className="text-sm text-blue-700 font-medium mb-1">Profile Summary:</p>
                        <p className="text-sm text-blue-600">{item.candidate.subtitle}</p>
                      </div>
                    )}

                    <div className="flex items-center space-x-3">
                      {item.candidate.cv && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // Create a temporary link element for download
                            const link = document.createElement('a');
                            link.href = `https://jobsy.systaio.com/${item.candidate.cv}`;
                            link.download = `${item.candidate.name}_CV.pdf`;
                            link.target = '_blank';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                          className="flex items-center space-x-2"
                        >
                          <FileText className="w-4 h-4" />
                          <span>Download CV</span>
                        </Button>
                      )}
                      {item.candidate.video && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // Toggle video display in the same card
                            const videoContainer = document.getElementById(`video-${item.id}`);
                            if (videoContainer) {
                              const isHidden = videoContainer.style.display === 'none';
                              videoContainer.style.display = isHidden ? 'block' : 'none';
                              
                              // If video is being shown, load existing transcription
                              if (isHidden) {
                                loadExistingTranscription(item.id);
                              }
                            }
                          }}
                          className="flex items-center space-x-2"
                        >
                          <Play className="w-4 h-4" />
                          <span>Watch Video</span>
                        </Button>
                      )}
                    </div>
                    
                    {/* Video Player Container */}
                    {item.candidate.video && (
                      <div 
                        id={`video-${item.id}`} 
                        className="mt-4 hidden"
                        style={{ display: 'none' }}
                      >
                        <div className="bg-black rounded-lg overflow-hidden">
                          <video 
                            controls 
                            autoPlay
                            muted
                            playsInline
                            preload="auto"
                            className="w-full h-64 object-cover"
                            src={`https://jobsy.systaio.com/${item.candidate.video}`}
                            onLoadStart={() => console.log('Video loading started')}
                            onCanPlay={() => console.log('Video can play')}
                            onPlay={() => console.log('Video started playing')}
                          >
                            Your browser does not support the video tag.
                          </video>
                          
                          {/* Subtitle Display Area */}
                          <div className="bg-black bg-opacity-75 p-4">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-white text-sm font-medium">Subtitles</h4>
                              <div className="flex items-center space-x-2">
                                <label className="text-white text-xs">Font Size:</label>
                                <select 
                                  className="text-xs bg-gray-700 text-white border border-gray-600 rounded px-2 py-1"
                                  onChange={(e) => {
                                    const subtitleText = document.getElementById(`subtitle-text-${item.id}`);
                                    if (subtitleText) {
                                      subtitleText.style.fontSize = e.target.value;
                                    }
                                  }}
                                  defaultValue="16px"
                                >
                                  <option value="14px">Small</option>
                                  <option value="16px">Medium</option>
                                  <option value="18px">Large</option>
                                  <option value="20px">Extra Large</option>
                                </select>
                              </div>
                            </div>
                            
                            {/* Subtitle Text Display */}
                            <div 
                              id={`subtitle-text-${item.id}`}
                              className="text-white text-center text-lg font-medium leading-relaxed min-h-[60px] flex items-center justify-center"
                              style={{ fontSize: '16px' }}
                            >
                              {generateSubtitleContent(item.candidate)}
                            </div>
                            
                            {/* Transcription Controls */}
                            <div className="flex items-center justify-center mt-3 mb-2">
                      <Button
                        variant="outline"
                        size="sm"
                                onClick={async () => {
                                  const videoUrl = `https://jobsy.systaio.com/${item.candidate.video}`;
                                  
                                  // First validate the video file
                                  const validation = await validateVideoFile(videoUrl);
                                  console.log('Video validation result:', validation);
                                  
                                  if (!validation.isValid) {
                                    console.error('Video validation failed:', validation.error);
                                    const subtitleElement = document.getElementById(`subtitle-text-${item.id}`);
                                    if (subtitleElement) {
                                      subtitleElement.innerHTML = `<div class="text-red-300 text-center">
                                        <div class="font-bold">Video validation failed</div>
                                        <div class="text-xs mt-1">${validation.error}</div>
                                        <div class="text-xs mt-1">Check video file format and content</div>
                                      </div>`;
                                    }
                                    return;
                                  }
                                  
                                  // If validation passes, proceed with transcription
                                  console.log('Video validation passed, starting transcription...');
                                  generateTranscriptionSubtitles(videoUrl, item.id);
                                }}
                                className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1"
                              >
                                🎤 Generate AI Subtitles
                      </Button>
                    </div>
                            
                            
                            
                            {/* Subtitle Controls */}
                            <div className="flex items-center justify-between mt-2">
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`subtitle-toggle-${item.id}`}
                                  defaultChecked
                                  className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
                                />
                                <label htmlFor={`subtitle-toggle-${item.id}`} className="text-white text-xs">
                                  Show Subtitles
                                </label>
                              </div>
                              
                              <div className="flex items-center space-x-2">
                                <label className="text-white text-xs">Position:</label>
                                <select 
                                  className="text-xs bg-gray-700 text-white border border-gray-600 rounded px-2 py-1"
                                  onChange={(e) => {
                                    const subtitleText = document.getElementById(`subtitle-text-${item.id}`);
                                    if (subtitleText) {
                                      subtitleText.className = `text-white text-center text-lg font-medium leading-relaxed min-h-[60px] flex items-center justify-center ${e.target.value}`;
                                    }
                                  }}
                                  defaultValue="justify-center"
                                >
                                  <option value="justify-start">Top</option>
                                  <option value="justify-center">Center</option>
                                  <option value="justify-end">Bottom</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col space-y-2 ml-4">
                    <div className="flex flex-col space-y-2">
                      <label className="text-sm font-medium text-gray-700">Update Status:</label>
                      <select
                        onChange={(e) => {
                          const selectedStatus = e.target.value;
                          console.log('Dropdown changed:', selectedStatus);
                          if (selectedStatus && selectedStatus !== 'select') {
                            console.log('Setting new status and opening modal for item:', item.id);
                            setNewStatus(selectedStatus);
                            setUpdatingStatus(item.id);
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        defaultValue="select"
                      >
                        <option value="select" disabled>Select Status</option>
                        <option value="active">Active</option>
                        <option value="contacted">Contacted</option>
                        <option value="interviewed">Interviewed</option>
                        <option value="hired">Hired</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRejectClick(item.id)}
                      className="flex items-center space-x-2 text-red-600 hover:text-red-700 border-red-300 hover:border-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Reject</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeFromShortlist(item.id)}
                      className="flex items-center space-x-2 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove</span>
                    </Button>
                   
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Rejection Modal */}
      {rejectingCandidate && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
          <div className="relative p-8 border w-full max-w-md max-h-full">
            <div className="relative bg-white rounded-lg shadow dark:bg-gray-700">
              <div className="flex justify-between items-start p-4 rounded-t border-b dark:border-gray-600">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Reject Candidate
                </h3>
                <button
                  type="button"
                  className="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center dark:hover:bg-gray-600 dark:hover:text-white"
                  onClick={handleRejectCancel}
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"></path></svg>
                </button>
              </div>
              <div className="p-6 space-y-6">
                <p className="text-base leading-relaxed text-gray-500 dark:text-gray-400">
                  Are you sure you want to reject this candidate? This action cannot be undone.
                </p>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter rejection reason (optional)"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <Button
                    onClick={handleRejectSubmit}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    Reject
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Update Modal */}
      {updatingStatus && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
          <div className="relative p-8 border w-full max-w-md max-h-full">
            <div className="relative bg-white rounded-lg shadow dark:bg-gray-700">
              <div className="flex justify-between items-start p-4 rounded-t border-b dark:border-gray-600">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Update Candidate Status
                </h3>
                <button
                  type="button"
                  className="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center dark:hover:bg-gray-600 dark:hover:text-white"
                  onClick={handleStatusUpdateCancel}
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"></path></svg>
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      New Status: {newStatus}
                    </label>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notes (optional):
                    </label>
                    <textarea
                      value={statusNotes}
                      onChange={(e) => setStatusNotes(e.target.value)}
                      placeholder="Enter any additional notes about this status change..."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-3">
                  <Button
                    onClick={handleStatusUpdateCancel}
                    variant="outline"
                    className="border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleStatusUpdateSubmit}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Update Status
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShortlistedCandidates;
