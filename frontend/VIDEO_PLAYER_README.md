# YouTube Video Player with Subtitle Support

This project now includes a hybrid video player that automatically detects YouTube URLs and provides access to YouTube's automatic subtitle/transcript functionality, while maintaining support for regular video files.

## Features

### 🎥 YouTube Player
- **Automatic Subtitle Detection**: YouTube automatically generates subtitles/transcripts for most videos
- **Multiple Language Support**: YouTube provides subtitles in various languages
- **Custom Controls**: Play/pause, volume, fullscreen, and subtitle toggle
- **YouTube Integration**: Direct link to open video on YouTube

### 📹 Regular Video Player
- **Multiple Formats**: Supports MP4, WebM, OGG, and other video formats
- **Custom Controls**: Volume, fullscreen, and download functionality
- **Fallback Support**: Graceful handling of unsupported formats

### 🔄 Hybrid Detection
- **Smart URL Detection**: Automatically detects YouTube URLs vs regular video files
- **Seamless Switching**: Same component handles both types seamlessly
- **Unified Interface**: Consistent user experience regardless of video type

## Components

### 1. YouTubePlayer
A dedicated YouTube player component using the YouTube IFrame API.

**Props:**
```typescript
interface YouTubePlayerProps {
  videoId: string;           // YouTube video ID
  width?: string | number;   // Player width
  height?: string | number;  // Player height
  autoplay?: boolean;        // Auto-play video
  controls?: boolean;        // Show custom controls
  showSubtitles?: boolean;   // Enable subtitles by default
  onPlay?: () => void;      // Play callback
  onPause?: () => void;     // Pause callback
  onEnd?: () => void;       // End callback
  onError?: (error: any) => void; // Error callback
  className?: string;        // Additional CSS classes
}
```

### 2. HybridVideoPlayer
A smart video player that automatically chooses between YouTube and regular video players.

**Props:**
```typescript
interface HybridVideoPlayerProps {
  videoUrl: string;          // Video URL (YouTube or regular)
  width?: string | number;   // Player width
  height?: string | number;  // Player height
  autoplay?: boolean;        // Auto-play video
  controls?: boolean;        // Show custom controls
  showSubtitles?: boolean;   // Enable subtitles (YouTube only)
  showDownloadButton?: boolean; // Show download button (regular videos)
  showYouTubeLink?: boolean; // Show YouTube link button
  onPlay?: () => void;      // Play callback
  onPause?: () => void;     // Pause callback
  onEnd?: () => void;       // End callback
  onError?: (error: any) => void; // Error callback
  className?: string;        // Additional CSS classes
}
```

### 3. YouTube Utilities
Helper functions for working with YouTube URLs and video IDs.

**Functions:**
```typescript
// Extract YouTube video ID from various URL formats
extractYouTubeVideoId(url: string): string | null

// Check if a string is a valid YouTube URL
isValidYouTubeUrl(url: string): boolean

// Generate YouTube embed URL
generateYouTubeEmbedUrl(videoId: string): string

// Generate YouTube watch URL
generateYouTubeWatchUrl(videoId: string): string

// Generate thumbnail URLs
generateYouTubeThumbnailUrl(videoId: string, quality: 'default' | 'medium' | 'high' | 'maxres'): string
```

## Usage Examples

### Basic YouTube Player
```tsx
import YouTubePlayer from '../components/YouTubePlayer';

<YouTubePlayer
  videoId="dQw4w9WgXcQ"
  width="100%"
  height={400}
  showSubtitles={true}
/>
```

### Hybrid Video Player
```tsx
import HybridVideoPlayer from '../components/HybridVideoPlayer';

// YouTube video
<HybridVideoPlayer
  videoUrl="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  width="100%"
  height={400}
  showSubtitles={true}
  showYouTubeLink={true}
/>

// Regular video file
<HybridVideoPlayer
  videoUrl="https://example.com/video.mp4"
  width="100%"
  height={400}
  showDownloadButton={true}
/>
```

### URL Detection
```tsx
import { extractYouTubeVideoId, isValidYouTubeUrl } from '../utils/youtubeUtils';

const videoUrl = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

if (isValidYouTubeUrl(videoUrl)) {
  const videoId = extractYouTubeVideoId(videoUrl);
  console.log('YouTube Video ID:', videoId); // "dQw4w9WgXcQ"
}
```

## Supported YouTube URL Formats

The player automatically detects and handles these YouTube URL formats:

- `https://www.youtube.com/watch?v=VIDEO_ID`
- `https://youtu.be/VIDEO_ID`
- `https://youtube.com/watch?v=VIDEO_ID`
- `https://m.youtube.com/watch?v=VIDEO_ID`
- `VIDEO_ID` (direct 11-character ID)

## Subtitle Features

### YouTube Subtitles
- **Automatic Generation**: YouTube generates subtitles for most videos
- **Language Detection**: Automatically detects available languages
- **Quality Control**: YouTube's AI provides accurate transcriptions
- **Accessibility**: Improves video accessibility for all users

### Subtitle Controls
- **Toggle Button**: Click the subtitle icon to enable/disable
- **Visual Indicator**: Shows "Subtitles ON" when enabled
- **Default State**: Subtitles are enabled by default for YouTube videos

## Implementation in Existing Components

### RecruiterViewCandidates.tsx
Updated to use `HybridVideoPlayer` instead of the basic HTML5 video element.

### ProfileModal.tsx
Added YouTube URL input field alongside file upload for video introduction.

### VideoPlayerDemo.tsx
New demo page showcasing both YouTube and regular video functionality.

## Benefits of YouTube Integration

1. **Automatic Subtitles**: No need to manually create subtitle files
2. **Language Support**: Multiple language options available
3. **Quality**: YouTube's AI provides accurate transcriptions
4. **Accessibility**: Better support for hearing-impaired users
5. **SEO**: Subtitles improve video discoverability
6. **User Experience**: Consistent playback across devices

## Browser Compatibility

- **YouTube Player**: Requires YouTube IFrame API (automatically loaded)
- **Regular Video**: Uses native HTML5 video support
- **Controls**: Custom CSS controls with fallback to native controls
- **Mobile**: Responsive design with touch-friendly controls

## Future Enhancements

- **Subtitle Language Selection**: Allow users to choose subtitle language
- **Subtitle Download**: Download subtitle files for offline use
- **Custom Subtitle Styling**: Apply custom CSS to subtitle appearance
- **Analytics**: Track video engagement and subtitle usage
- **Playlist Support**: Handle YouTube playlists and multiple videos

## Troubleshooting

### YouTube Player Not Loading
- Check if YouTube IFrame API is accessible
- Verify video ID is correct
- Ensure video is not private or restricted

### Subtitles Not Showing
- Verify subtitles are available for the video
- Check if subtitles are enabled in player settings
- Some videos may not have auto-generated subtitles

### Regular Video Not Playing
- Check video format compatibility
- Verify video URL is accessible
- Ensure proper CORS headers for external videos

## Demo Page

Visit `/video-player-demo` to test both YouTube and regular video functionality with sample videos and custom URL inputs.
