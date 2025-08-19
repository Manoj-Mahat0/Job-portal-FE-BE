import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card, { CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  FileText, 
  MessageSquare,
  Send,
  Calendar
} from 'lucide-react';
import { ApiService } from '../api/api';
import { toast } from 'sonner';

interface Candidate {
  id: number;
  name: string;
  email: string;
  phone: string;
  language?: string;
  subtitle?: string;
  address?: string;
  cv?: string;
  video?: string;
  masked_email?: string;
  masked_phone?: string;
  skills?: string;
}

interface ContactData {
  applicationId: number;
  candidate: Candidate;
  jobTitle: string;
}

const ContactCandidate: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [contactMethod, setContactMethod] = useState('email');
  const [contactNotes, setContactNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [shortlisting, setShortlisting] = useState(false);
  const [viewed, setViewed] = useState(false);
  const [userData, setUserData] = useState<any>(null);

  // Get data from location state
  const contactData: ContactData | null = location.state?.contactData;

  // Recruiter-only access and view count increment
  useEffect(() => {
    const userType = localStorage.getItem('user_type');
    const userDataStr = localStorage.getItem('user_data');
    if (!userDataStr || userType !== 'recruiter') {
      navigate('/recruiter/login');
      return;
    }
    const user = JSON.parse(userDataStr);
    setUserData(user);
    // Increment view count only once per visit
    if (contactData && user && !viewed) {
      ApiService.getCandidateProfileForRecruiter(contactData.candidate.id, user.id)
        .then(() => setViewed(true))
        .catch(() => {});
    }
  }, [contactData, navigate, viewed]);

  if (!contactData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">No Candidate Data</h2>
          <p className="text-gray-600 mb-4">No candidate information was provided.</p>
          <Button onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const handleContactSubmit = async () => {
    if (!contactData) return;

    setLoading(true);
    try {
      await ApiService.contactCandidate(
        contactData.applicationId,
        contactMethod,
        contactNotes
      );
      
      toast.success('Contact recorded successfully!');
      navigate(-1);
    } catch (error) {
      console.error('Error recording contact:', error);
      toast.error('Failed to record contact');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate(-1);
  };

  const getContactInfo = () => {
    switch (contactMethod) {
      case 'email':
        return contactData.candidate.email; // Show actual email, not masked
      case 'phone':
        return contactData.candidate.phone; // Show actual phone, not masked
      case 'address':
        return contactData.candidate.address || 'No address available';
      default:
        return '';
    }
  };

  // Shortlist handler
  const handleShortlist = async () => {
    if (!userData || !contactData) return;
    setShortlisting(true);
    try {
      await ApiService.quickShortlistCandidate(
        contactData.candidate.id,
        userData.id,
        undefined // jobId can be added if available
      );
      toast.success('Candidate added to shortlist!');
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || 'Failed to shortlist candidate');
    } finally {
      setShortlisting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8 flex items-center justify-center">
      <div className="w-full max-w-2xl mx-auto">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="mb-2 sm:mb-0"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Applicants
            </Button>
            <h1 className="text-3xl font-bold text-gray-900 mt-2 text-center sm:text-left">Contact Candidate</h1>
            <p className="text-gray-600 mt-1 text-center sm:text-left">Reach out to {contactData.candidate.name} for the {contactData.jobTitle} position</p>
          </div>
          <Button
            onClick={handleShortlist}
            disabled={shortlisting}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg shadow"
          >
            {shortlisting ? 'Shortlisting...' : 'Shortlist Candidate'}
          </Button>
        </div>
        <Card className="shadow-2xl rounded-2xl border-0">
          {/* Colored header/avatar */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-t-2xl px-8 py-6 flex items-center gap-4">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg">
              <User className="w-10 h-10 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">{contactData.candidate.name}</h2>
              <div className="flex items-center gap-3 mt-1">
                <Mail className="w-4 h-4 text-white opacity-80" />
                <span className="text-white/90 text-sm">{contactData.candidate.email}</span>
                <Phone className="w-4 h-4 text-white opacity-80 ml-4" />
                <span className="text-white/90 text-sm">{contactData.candidate.phone}</span>
              </div>
            </div>
          </div>
          <CardContent className="space-y-8 p-8">
            {/* Info grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-700 text-sm">{contactData.candidate.address || 'No address provided'}</span>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="text-xs">{contactData.jobTitle}</Badge>
                  </div>
                </div>
                {/* Skills */}
                {contactData.candidate.skills && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      {contactData.candidate.skills.split(',').map((skill: string, index: number) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-blue-100 text-blue-800 text-xs rounded-full shadow-sm border border-blue-200"
                        >
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {/* CV Link */}
                {contactData.candidate.cv && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Resume/CV</h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(`https://jobsy.systaio.com/${contactData.candidate.cv}`, '_blank')}
                      className="flex items-center space-x-2 border-blue-600 text-blue-600 hover:bg-blue-50"
                    >
                      <FileText className="w-4 h-4" />
                      <span>View CV</span>
                    </Button>
                  </div>
                )}
              </div>
              {/* Video Section */}
              {contactData.candidate.video && (
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Introduction Video</h4>
                  <div className="rounded-lg overflow-hidden border border-gray-200 bg-gray-50 p-2 flex justify-center">
                    <video
                      controls
                      width="100%"
                      style={{ maxWidth: 350, borderRadius: 12 }}
                      src={contactData.candidate.video.startsWith('http')
                        ? contactData.candidate.video
                        : `https://jobsy.systaio.com/${contactData.candidate.video}`}
                    >
                      Your browser does not support the video tag.
                    </video>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ContactCandidate;
