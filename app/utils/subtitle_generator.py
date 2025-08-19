import os
import whisper
import tempfile
import logging
from typing import Optional, Tuple

# Try to import audio dependencies, but handle gracefully if they fail
try:
    from pydub import AudioSegment
    AUDIO_AVAILABLE = True
except ImportError as e:
    logging.warning(f"Audio processing dependencies not available: {e}")
    logging.warning("Subtitle generation will be limited to direct audio files only")
    AUDIO_AVAILABLE = False
    AudioSegment = None

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class SubtitleGenerator:
    def __init__(self):
        """Initialize the subtitle generator with Whisper model"""
        try:
            # Load Whisper model (base model for faster processing)
            self.model = whisper.load_model("base")
            logger.info("Whisper model loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load Whisper model: {e}")
            self.model = None
    
    def extract_audio_from_video(self, video_path: str) -> Optional[str]:
        """
        Extract audio from video file and return temporary audio file path
        
        Args:
            video_path: Path to the video file
            
        Returns:
            Path to temporary audio file or None if failed
        """
        if not AUDIO_AVAILABLE:
            logger.error("Audio processing not available - pydub dependencies missing")
            return None
            
        try:
            # Create temporary file for audio
            temp_audio = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
            temp_audio_path = temp_audio.name
            temp_audio.close()
            
            # Load video and extract audio
            video = AudioSegment.from_file(video_path, format="mp4")
            
            # Convert to mono and set sample rate for better speech recognition
            audio = video.set_channels(1).set_frame_rate(16000)
            
            # Export as WAV
            audio.export(temp_audio_path, format="wav")
            
            logger.info(f"Audio extracted successfully to {temp_audio_path}")
            return temp_audio_path
            
        except Exception as e:
            logger.error(f"Failed to extract audio from video: {e}")
            return None
    
    def generate_subtitle_from_audio(self, audio_path: str, language: str = "en") -> Tuple[bool, str]:
        """
        Generate subtitle from audio file (when video processing is not available)
        
        Args:
            audio_path: Path to the audio file
            language: Source language (default: English)
            
        Returns:
            Tuple of (success: bool, subtitle: str)
        """
        if not self.model:
            return False, "Whisper model not available"
        
        try:
            # Transcribe audio with Whisper
            result = self.model.transcribe(
                audio_path,
                language=language,
                task="transcribe",
                verbose=False,
                fp16=False,
                initial_prompt="This is a professional video introduction. Please provide clear, professional English subtitles."
            )
            
            if result and "text" in result:
                subtitle = result["text"].strip()
                logger.info(f"Subtitle generated successfully: {subtitle[:100]}...")
                return True, subtitle
            else:
                return False, "No transcription result"
                
        except Exception as e:
            logger.error(f"Whisper transcription failed: {e}")
            return False, f"Transcription failed: {str(e)}"
    
    def generate_subtitle(self, video_path: str, language: str = "en") -> Tuple[bool, str]:
        """
        Generate English subtitle from video file
        
        Args:
            video_path: Path to the video file
            language: Source language (default: English)
            
        Returns:
            Tuple of (success: bool, subtitle: str)
        """
        if not self.model:
            return False, "Whisper model not available"
        
        # Check if it's already an audio file
        if video_path.lower().endswith(('.mp3', '.wav', '.m4a', '.flac', '.ogg')):
            return self.generate_subtitle_from_audio(video_path, language)
        
        if not AUDIO_AVAILABLE:
            return False, "Video processing not available - please provide audio files directly or install audio dependencies"
        
        try:
            # Extract audio from video
            audio_path = self.extract_audio_from_video(video_path)
            if not audio_path:
                return False, "Failed to extract audio from video"
            
            try:
                # Transcribe audio with Whisper
                result = self.model.transcribe(
                    audio_path,
                    language=language,
                    task="transcribe",
                    verbose=False,
                    fp16=False,
                    initial_prompt="This is a professional video introduction. Please provide clear, professional English subtitles."
                )
                
                # Clean up temporary audio file
                if os.path.exists(audio_path):
                    os.unlink(audio_path)
                
                if result and "text" in result:
                    subtitle = result["text"].strip()
                    logger.info(f"Subtitle generated successfully: {subtitle[:100]}...")
                    return True, subtitle
                else:
                    return False, "No transcription result"
                    
            except Exception as e:
                logger.error(f"Whisper transcription failed: {e}")
                # Clean up temporary audio file
                if os.path.exists(audio_path):
                    os.unlink(audio_path)
                return False, f"Transcription failed: {str(e)}"
                
        except Exception as e:
            logger.error(f"Subtitle generation failed: {e}")
            return False, f"Subtitle generation failed: {str(e)}"
    
    def generate_timestamped_subtitle(self, video_path: str, language: str = "en") -> Tuple[bool, list]:
        """
        Generate timestamped English subtitles from video file
        
        Args:
            video_path: Path to the video file
            language: Source language (default: English)
            
        Returns:
            Tuple of (success: bool, subtitles: list of dicts with start, end, text)
        """
        if not self.model:
            return False, []
        
        # Check if it's already an audio file
        if video_path.lower().endswith(('.mp3', '.wav', '.m4a', '.flac', '.ogg')):
            return self.generate_timestamped_subtitle_from_audio(video_path, language)
        
        if not AUDIO_AVAILABLE:
            return False, []
        
        try:
            # Extract audio from video
            audio_path = self.extract_audio_from_video(video_path)
            if not audio_path:
                return False, []
            
            try:
                # Transcribe audio with timestamps
                result = self.model.transcribe(
                    audio_path,
                    language=language,
                    task="transcribe",
                    verbose=False,
                    fp16=False,
                    initial_prompt="This is a professional video introduction. Please provide clear, professional English subtitles with accurate timestamps."
                )
                
                # Clean up temporary audio file
                if os.path.exists(audio_path):
                    os.unlink(audio_path)
                
                if result and "segments" in result:
                    subtitles = []
                    for segment in result["segments"]:
                        subtitles.append({
                            "start": segment["start"],
                            "end": segment["end"],
                            "text": segment["text"].strip()
                        })
                    
                    logger.info(f"Timestamped subtitles generated: {len(subtitles)} segments")
                    return True, subtitles
                else:
                    return False, []
                    
            except Exception as e:
                logger.error(f"Whisper timestamped transcription failed: {e}")
                # Clean up temporary audio file
                if os.path.exists(audio_path):
                    os.unlink(audio_path)
                return False, []
                
        except Exception as e:
            logger.error(f"Timestamped subtitle generation failed: {e}")
            return False, []
    
    def generate_timestamped_subtitle_from_audio(self, audio_path: str, language: str = "en") -> Tuple[bool, list]:
        """
        Generate timestamped subtitle from audio file (when video processing is not available)
        
        Args:
            audio_path: Path to the audio file
            language: Source language (default: English)
            
        Returns:
            Tuple of (success: bool, subtitles: list of dicts with start, end, text)
        """
        if not self.model:
            return False, []
        
        try:
            # Transcribe audio with timestamps
            result = self.model.transcribe(
                audio_path,
                language=language,
                task="transcribe",
                verbose=False,
                fp16=False,
                initial_prompt="This is a professional video introduction. Please provide clear, professional English subtitles with accurate timestamps."
            )
            
            if result and "segments" in result:
                subtitles = []
                for segment in result["segments"]:
                    subtitles.append({
                        "start": segment["start"],
                        "end": segment["end"],
                        "text": segment["text"].strip()
                    })
                
                logger.info(f"Timestamped subtitles generated: {len(subtitles)} segments")
                return True, subtitles
            else:
                return False, []
                
        except Exception as e:
            logger.error(f"Whisper timestamped transcription failed: {e}")
            return False, []

# Global instance
subtitle_generator = SubtitleGenerator()
