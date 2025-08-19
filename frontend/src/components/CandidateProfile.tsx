import React from 'react';
import Card from './ui/Card';
import { Play, User, MapPin, Languages, ArrowRight } from 'lucide-react';

interface CandidateProfileProps {
  id: number;
  name: string;
  email: string;
  phone: string;
  language: string;
  cv?: string;
  video?: string;
  subtitle?: string;
  location?: string;
  experience?: string;
  skills?: string[];
  avatar?: string;
  // Masked data fields
  masked_name?: string;
  masked_email?: string;
  masked_phone?: string;
  showMaskedData?: boolean;
  // Showcase mode for landing page
  isShowcase?: boolean;
}

const CandidateProfile: React.FC<CandidateProfileProps> = ({
  id,
  name,
  email,
  phone,
  language,
  cv,
  video,
  subtitle,
  location = 'Remote',
  experience = '2+ years',
  skills = ['React', 'TypeScript', 'Node.js'],
  avatar,
  masked_name,
  masked_email,
  masked_phone,
  showMaskedData = false,
  isShowcase = false,
}) => {
  // Use masked data if available and showMaskedData is true
  const displayName = showMaskedData && masked_name ? masked_name : name;
  const displayEmail = showMaskedData && masked_email ? masked_email : email;
  const displayPhone = showMaskedData && masked_phone ? masked_phone : phone;

  return (
    <Card className="p-6 hover:shadow-2xl transition-all duration-500 relative" hover>
      {/* Showcase Indicator */}
      {isShowcase && (
        <div className="absolute top-4 right-4 bg-primary-600 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-1 shadow-lg">
          <span>Click to Access</span>
          <ArrowRight className="w-3 h-3" />
        </div>
      )}
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
            {avatar ? (
              <img src={avatar} alt={displayName} className="w-full h-full rounded-full object-cover" />
            ) : (
              displayName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900">{displayName}</h3>
            <p className="text-gray-600 flex items-center">
              <MapPin className="w-4 h-4 mr-1" />
              {location}
            </p>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Languages className="w-4 h-4" />
            <span className="bg-primary-100 text-primary-800 px-2 py-1 rounded-full text-xs font-medium">
              {language}
            </span>
          </div>
        </div>

        {/* Video Section */}
        {video && (
          <div className="relative group">
            <div className="aspect-video bg-gray-200 rounded-lg overflow-hidden">
              <video
                className="w-full h-full object-cover"
                poster={`https://picsum.photos/400/225?random=${id}`}
                controls
              >
                <source src={video} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
              <div className="absolute inset-0 bg-black bg-opacity-20 group-hover:bg-opacity-0 transition-all duration-300 flex items-center justify-center">
                <Play className="w-12 h-12 text-white group-hover:opacity-0 transition-opacity duration-300" />
              </div>
            </div>
            {subtitle && (
              <p className="text-sm text-gray-600 mt-2 italic">"{subtitle}"</p>
            )}
          </div>
        )}

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Experience</p>
            <p className="font-medium text-gray-900">{experience}</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-gray-500">Contact</p>
            <p className="font-medium text-gray-900">{displayEmail}</p>
          </div>
        </div>

        {/* Skills */}
        <div className="space-y-2">
          <p className="text-sm text-gray-500">Skills</p>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill, index) => (
              <span
                key={index}
                className="bg-secondary-100 text-secondary-800 px-3 py-1 rounded-full text-xs font-medium"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-4">
          {isShowcase ? (
            <div className="w-full text-center">
              <div className="inline-flex items-center space-x-2 text-primary-600 font-medium">
                <span>View Profile</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          ) : (
            <>
              <button className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors duration-200 font-medium">
                View Profile
              </button>
              {/* <button className="flex-1 border border-primary-600 text-primary-600 py-2 px-4 rounded-lg hover:bg-primary-50 transition-colors duration-200 font-medium">
                Contact
              </button> */}
            </>
          )}
        </div>
      </div>
    </Card>
  );
};

export default CandidateProfile; 