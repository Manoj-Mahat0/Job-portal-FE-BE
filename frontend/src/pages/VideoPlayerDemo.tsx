import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Video, Youtube } from 'lucide-react';
import HybridVideoPlayer from '../components/HybridVideoPlayer';
import YouTubePlayer from '../components/YouTubePlayer';
import { extractYouTubeVideoId, isValidYouTubeUrl } from '../utils/youtubeUtils';

const VideoPlayerDemo: React.FC = () => {
  const navigate = useNavigate();
  const [videoUrl, setVideoUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [selectedVideo, setSelectedVideo] = useState<string>('');

  const sampleVideos = [
    {
      name: 'Sample MP4 Video',
      url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
      type: 'mp4'
    },
    {
      name: 'Sample WebM Video',
      url: 'https://sample-videos.com/zip/10/webm/SampleVideo_1280x720_1mb.webm',
      type: 'webm'
    }
  ];

  const sampleYouTubeVideos = [
    {
      name: 'YouTube Demo Video 1',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      type: 'youtube'
    },
    {
      name: 'YouTube Demo Video 2',
      url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
      type: 'youtube'
    }
  ];

  const handleVideoSelect = (url: string) => {
    setSelectedVideo(url);
    setVideoUrl(url);
    setYoutubeUrl('');
  };

  const handleYouTubeUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setYoutubeUrl(url);
    if (isValidYouTubeUrl(url)) {
      setSelectedVideo(url);
      setVideoUrl('');
    }
  };

  const handleCustomUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setVideoUrl(url);
    setSelectedVideo(url);
    setYoutubeUrl('');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Video Player Demo</h1>
              <p className="text-gray-600">Test YouTube and regular video playback with subtitle support</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Video Player Section */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Video Player</h2>
              
              {selectedVideo ? (
                <div className="space-y-4">
                  <HybridVideoPlayer
                    videoUrl={selectedVideo}
                    width="100%"
                    height={300}
                    controls={true}
                    showSubtitles={true}
                    showDownloadButton={true}
                    showYouTubeLink={true}
                    onPlay={() => console.log('Video started playing')}
                    onPause={() => console.log('Video paused')}
                    onError={(error) => console.error('Video error:', error)}
                  />
                  
                  <div className="text-sm text-gray-600">
                    <p><strong>Current Video:</strong> {selectedVideo}</p>
                    <p><strong>Type:</strong> {isValidYouTubeUrl(selectedVideo) ? 'YouTube Video' : 'Regular Video File'}</p>
                    {isValidYouTubeUrl(selectedVideo) && (
                      <p><strong>Video ID:</strong> {extractYouTubeVideoId(selectedVideo)}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <Video className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p>Select a video to start playing</p>
                </div>
              )}
            </div>
          </div>

          {/* Video Selection Section */}
          <div className="space-y-6">
            {/* Sample Videos */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Sample Videos</h3>
              <div className="space-y-3">
                {sampleVideos.map((video, index) => (
                  <button
                    key={index}
                    onClick={() => handleVideoSelect(video.url)}
                    className="w-full p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors text-left"
                  >
                    <div className="flex items-center space-x-3">
                      <Video className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="font-medium text-gray-900">{video.name}</p>
                        <p className="text-sm text-gray-500">{video.type.toUpperCase()} format</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Sample YouTube Videos */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Sample YouTube Videos</h3>
              <div className="space-y-3">
                {sampleYouTubeVideos.map((video, index) => (
                  <button
                    key={index}
                    onClick={() => handleVideoSelect(video.url)}
                    className="w-full p-3 border border-gray-200 rounded-lg hover:border-red-300 hover:bg-red-50 transition-colors text-left"
                  >
                    <div className="flex items-center space-x-3">
                      <Youtube className="w-5 h-5 text-red-600" />
                      <div>
                        <p className="font-medium text-gray-900">{video.name}</p>
                        <p className="text-sm text-gray-500">YouTube with subtitles</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom URL Input */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Custom Video URL</h3>
              
              {/* YouTube URL Input */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  YouTube Video URL
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={youtubeUrl}
                  onChange={handleYouTubeUrlChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Paste a YouTube URL to test subtitle/transcript features
                </p>
              </div>

              {/* Regular Video URL Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Regular Video URL
                </label>
                <input
                  type="url"
                  placeholder="https://example.com/video.mp4"
                  value={videoUrl}
                  onChange={handleCustomUrlChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Paste a direct video file URL
                </p>
              </div>
            </div>

            {/* Features Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">Features</h3>
              <div className="space-y-2 text-sm text-blue-800">
                <div className="flex items-center space-x-2">
                  <Youtube className="w-4 h-4 text-red-600" />
                  <span>YouTube videos with automatic subtitle/transcript support</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Video className="w-4 h-4 text-blue-600" />
                  <span>Regular video files (MP4, WebM, OGG)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Play className="w-4 h-4 text-green-600" />
                  <span>Custom controls with volume and fullscreen</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-4 text-purple-600">📝</span>
                  <span>Automatic language detection for subtitles</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayerDemo;
