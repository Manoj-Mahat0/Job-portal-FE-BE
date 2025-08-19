import React, { useState } from 'react';
import { Video, Play, Pause, Volume2, VolumeX, Download, ExternalLink } from 'lucide-react';
import YouTubePlayer from './YouTubePlayer';
import { extractYouTubeVideoId, isValidYouTubeUrl } from '../utils/youtubeUtils';

interface HybridVideoPlayerProps {
  videoUrl: string;
  width?: string | number;
  height?: string | number;
  autoplay?: boolean;
  controls?: boolean;
  showSubtitles?: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
  onError?: (error: any) => void;
  className?: string;
  showDownloadButton?: boolean;
  showYouTubeLink?: boolean;
}

const HybridVideoPlayer: React.FC<HybridVideoPlayerProps> = ({
  videoUrl,
  width = '100%',
  height = '400',
  autoplay = false,
  controls = true,
  showSubtitles = true,
  onPlay,
  onPause,
  onEnd,
  onError,
  className = '',
  showDownloadButton = true,
  showYouTubeLink = true
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [showControls, setShowControls] = useState(true);

  // Check if this is a YouTube video
  const isYouTubeVideo = isValidYouTubeUrl(videoUrl);
  const youtubeVideoId = extractYouTubeVideoId(videoUrl);

  const handlePlay = () => {
    setIsPlaying(true);
    onPlay?.();
  };

  const handlePause = () => {
    setIsPlaying(false);
    onPause?.();
  };

  const handleEnd = () => {
    setIsPlaying(false);
    onEnd?.();
  };

  const handleError = (error: any) => {
    onError?.(error);
  };

  const handleDownload = () => {
    if (videoUrl) {
      const link = document.createElement('a');
      link.href = videoUrl;
      link.download = videoUrl.split('/').pop() || 'video';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleYouTubeLink = () => {
    if (youtubeVideoId) {
      const youtubeUrl = `https://www.youtube.com/watch?v=${youtubeVideoId}`;
      window.open(youtubeUrl, '_blank');
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    setTimeout(() => setShowControls(false), 3000);
  };

  if (isYouTubeVideo && youtubeVideoId) {
    return (
      <div className={`relative ${className}`}>
        <YouTubePlayer
          videoId={youtubeVideoId}
          width={width}
          height={height}
          autoplay={autoplay}
          controls={controls}
          showSubtitles={showSubtitles}
          onPlay={handlePlay}
          onPause={handlePause}
          onEnd={handleEnd}
          onError={handleError}
        />
        
        {/* YouTube-specific controls */}
        {showYouTubeLink && (
          <div className="absolute top-4 right-4 flex space-x-2">
            <button
              onClick={handleYouTubeLink}
              className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-full text-sm flex items-center space-x-1 transition-colors"
              title="Open on YouTube"
            >
              <ExternalLink className="w-4 h-4" />
              <span>YouTube</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // Regular video player for non-YouTube videos
  return (
    <div 
      className={`relative bg-black rounded-lg overflow-hidden ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setShowControls(false)}
    >
      <video
        width={width}
        height={height}
        controls={!controls} // Hide HTML5 controls if we're using custom ones
        autoPlay={autoplay}
        muted={isMuted}
        onPlay={handlePlay}
        onPause={handlePause}
        onEnded={handleEnd}
        onError={handleError}
        className="w-full h-full object-cover"
      >
        <source src={videoUrl} type="video/mp4" />
        <source src={videoUrl} type="video/webm" />
        <source src={videoUrl} type="video/ogg" />
        Your browser does not support the video tag.
      </video>

      {/* Custom Controls Overlay */}
      {controls && (
        <div 
          className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-300 ${
            showControls ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {/* Play/Pause Button */}
              <button
                onClick={() => {
                  const video = document.querySelector('video');
                  if (video) {
                    if (isPlaying) {
                      video.pause();
                    } else {
                      video.play();
                    }
                  }
                }}
                className="text-white hover:text-blue-500 transition-colors"
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              </button>

              {/* Volume Control */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    const video = document.querySelector('video');
                    if (video) {
                      video.muted = !isMuted;
                      setIsMuted(!isMuted);
                    }
                  }}
                  className="text-white hover:text-blue-500 transition-colors"
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={(e) => {
                    const newVolume = parseFloat(e.target.value);
                    setVolume(newVolume);
                    const video = document.querySelector('video');
                    if (video) {
                      video.volume = newVolume;
                    }
                  }}
                  className="w-16 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
                />
              </div>
            </div>

            <div className="flex items-center space-x-3">
              {/* Download Button */}
              {showDownloadButton && (
                <button
                  onClick={handleDownload}
                  className="text-white hover:text-blue-500 transition-colors"
                  title="Download Video"
                >
                  <Download className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Video Type Indicator */}
      <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-1 rounded-full text-sm">
        <Video className="w-4 h-4 inline mr-1" />
        Video File
      </div>
    </div>
  );
};

export default HybridVideoPlayer;
