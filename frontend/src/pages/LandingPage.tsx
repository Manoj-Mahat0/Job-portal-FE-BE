import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Button from '../components/ui/Button';
import CandidateProfile from '../components/CandidateProfile';
import { ApiService } from '../api/api';
import { 
  Briefcase, 
  Users, 
  Globe, 
  ArrowRight, 
  Play,
  Star,
  CheckCircle,
  TrendingUp
} from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
      offset: 100,
    });

    // Fetch latest 5 candidates with masked data for showcase
    const fetchCandidates = async () => {
      try {
        const response = await ApiService.getLatestCandidatesMasked(5);
        setCandidates(response.data || []);
      } catch (error) {
        console.error('Error fetching candidates:', error);
        setCandidates([]); // Only show from database, no fallback
      } finally {
        setLoading(false);
      }
    };

    fetchCandidates();
  }, []);

  const features = [
    {
      icon: <Globe className="w-8 h-8" />,
      title: "Multi-Language Support",
      description: "Connect with candidates and recruiters from around the world"
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: "Verified Profiles",
      description: "All candidates and recruiters are thoroughly verified"
    },
    {
      icon: <Briefcase className="w-8 h-8" />,
      title: "Direct Hiring",
      description: "Skip the middleman and hire directly from our platform"
    },
    {
      icon: <CheckCircle className="w-8 h-8" />,
      title: "Quality Assurance",
      description: "Rigorous screening process ensures top talent"
    }
  ];

  const stats = [
    { number: "500+", label: "Active Candidates" },
    { number: "100+", label: "Verified Recruiters" },
    { number: "50+", label: "Languages Supported" },
    { number: "95%", label: "Success Rate" }
  ];

  const handleCandidateClick = () => {
    // Check if user is logged in and is a recruiter
    const userType = localStorage.getItem('user_type');
    const userToken = localStorage.getItem('user_token');
    
    if (!userToken || userType !== 'recruiter') {
      // Redirect to recruiter login if not authenticated
      navigate('/recruiter/login');
    } else {
      // If authenticated as recruiter, go to dashboard
      navigate('/recruiter/dashboard');
    }
  };

  const handleViewMoreClick = () => {
    // Check if user is logged in and is a recruiter
    const userType = localStorage.getItem('user_type');
    const userToken = localStorage.getItem('user_token');
    
    if (!userToken || userType !== 'recruiter') {
      // Redirect to recruiter login if not authenticated
      navigate('/recruiter/login');
    } else {
      // If authenticated as recruiter, go to dashboard
      navigate('/recruiter/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-purple-600 rounded-lg"></div>
              <span className="text-xl font-bold text-gray-900">JobPortal</span>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" onClick={() => navigate('/login')}>
                Login
              </Button>
              <Button onClick={() => navigate('/signup')}>
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center" data-aos="fade-up">
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6">
              Find Your Dream Job
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-purple-600">
                Across Languages
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Connect with global opportunities and talented professionals. Whether you're hiring or looking for your next role, 
              our platform bridges language barriers and cultural gaps.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button size="lg" onClick={() => navigate('/login')} className="group">
                Join as Candidate
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
                             <Button variant="outline" size="lg" onClick={() => navigate('/recruiter/login')}>
                 Join as Recruiter
               </Button>
            </div>
          </div>
        </div>
        
        {/* Floating Elements */}
        <div className="absolute top-20 left-10 w-20 h-20 bg-primary-200 rounded-full opacity-20 animate-bounce-slow"></div>
        <div className="absolute top-40 right-20 w-16 h-16 bg-purple-200 rounded-full opacity-20 animate-bounce-slow" style={{animationDelay: '1s'}}></div>
        <div className="absolute bottom-20 left-20 w-12 h-12 bg-blue-200 rounded-full opacity-20 animate-bounce-slow" style={{animationDelay: '2s'}}></div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8" data-aos="fade-up">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary-600 mb-2">{stat.number}</div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16" data-aos="fade-up">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Why Choose Our Platform?</h2>
            <p className="text-xl text-gray-600">We make global hiring simple and effective</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center p-6 bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300" data-aos="fade-up" data-aos-delay={index * 100}>
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4 text-primary-600">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Candidates Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16" data-aos="fade-up">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Latest Candidates Showcase</h2>
            <p className="text-xl text-gray-600">Click on any candidate to access the full recruiter dashboard</p>
          </div>
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              <p className="mt-4 text-gray-600">Loading candidates...</p>
            </div>
          ) : candidates.length > 0 ? (
            <Swiper
              modules={[Autoplay, Pagination]}
              spaceBetween={30}
              slidesPerView={1}
              loop={true}
              autoplay={{ delay: 2500, disableOnInteraction: false }}
              pagination={{ clickable: true }}
              breakpoints={{
                640: { slidesPerView: 1 },
                768: { slidesPerView: 2 },
                1024: { slidesPerView: 3 },
              }}
              className="pb-8"
            >
              {candidates.map((candidate, index) => (
                <SwiperSlide key={candidate.id}>
                  <div
                    data-aos="fade-up"
                    data-aos-delay={index * 200}
                    className="cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-xl h-full flex items-stretch"
                    onClick={handleCandidateClick}
                    title="View Candidate Profile"
                  >
                    <CandidateProfile
                      {...candidate}
                      showMaskedData={true}
                      masked_name={candidate.name}
                      masked_email={candidate.email}
                      masked_phone={candidate.phone}
                      isShowcase={true}
                    />
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600">No candidates available at the moment.</p>
            </div>
          )}
          <div className="text-center mt-12" data-aos="fade-up">
            <Button variant="outline" size="lg" onClick={handleViewMoreClick}>
              View More
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary-600 to-purple-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div data-aos="fade-up">
            <h2 className="text-4xl font-bold text-white mb-4">Ready to Get Started?</h2>
            <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
              Join thousands of professionals and companies already using our platform to find their perfect match.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button variant="secondary" size="lg" onClick={() => navigate('/jobs')}>
                Find Jobs
              </Button>
              <Button variant="outline" size="lg" onClick={() => navigate('/recruiter/signup')} className="border-white text-white hover:bg-white hover:text-primary-600">
                  Post a Job
              </Button>
            </div>
            <div className="mt-4">
              <button
                onClick={() => navigate('/admin/login')}
                className="text-white/80 hover:text-white text-sm underline"
              >
                Admin Login
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-purple-600 rounded-lg"></div>
                <span className="text-xl font-bold">JobPortal</span>
              </div>
              <p className="text-gray-400">Connecting global talent with opportunities.</p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">For Candidates</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Find Jobs</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Create Profile</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Career Advice</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">For Recruiters</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Post Jobs</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Find Candidates</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 JobPortal. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage; 