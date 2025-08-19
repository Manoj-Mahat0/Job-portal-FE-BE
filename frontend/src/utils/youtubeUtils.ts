/**
 * Extract YouTube video ID from various YouTube URL formats
 * Supports:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://youtube.com/watch?v=VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 * - VIDEO_ID (direct ID)
 */
export const extractYouTubeVideoId = (url: string): string | null => {
  if (!url) return null;

  // If it's already just a video ID (11 characters, alphanumeric, hyphens, underscores)
  if (/^[a-zA-Z0-9_-]{11}$/.test(url)) {
    return url;
  }

  // YouTube watch URL pattern
  const watchPattern = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/watch\?.*&v=)([a-zA-Z0-9_-]{11})/;
  const match = url.match(watchPattern);
  
  if (match && match[1]) {
    return match[1];
  }

  return null;
};

/**
 * Check if a string is a valid YouTube URL or video ID
 */
export const isValidYouTubeUrl = (url: string): boolean => {
  return extractYouTubeVideoId(url) !== null;
};

/**
 * Generate YouTube embed URL from video ID
 */
export const generateYouTubeEmbedUrl = (videoId: string): string => {
  return `https://www.youtube.com/embed/${videoId}`;
};

/**
 * Generate YouTube watch URL from video ID
 */
export const generateYouTubeWatchUrl = (videoId: string): string => {
  return `https://www.youtube.com/watch?v=${videoId}`;
};

/**
 * Generate YouTube thumbnail URL from video ID
 */
export const generateYouTubeThumbnailUrl = (videoId: string, quality: 'default' | 'medium' | 'high' | 'maxres' = 'medium'): string => {
  const qualities = {
    default: 'default.jpg',
    medium: 'mqdefault.jpg',
    high: 'hqdefault.jpg',
    maxres: 'maxresdefault.jpg'
  };
  
  return `https://img.youtube.com/vi/${videoId}/${qualities[quality]}`;
};

/**
 * Get all available thumbnail qualities for a YouTube video
 */
export const getAllYouTubeThumbnails = (videoId: string) => {
  return {
    default: generateYouTubeThumbnailUrl(videoId, 'default'),
    medium: generateYouTubeThumbnailUrl(videoId, 'medium'),
    high: generateYouTubeThumbnailUrl(videoId, 'high'),
    maxres: generateYouTubeThumbnailUrl(videoId, 'maxres')
  };
};
