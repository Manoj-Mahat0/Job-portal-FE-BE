import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import LandingPage from './pages/LandingPage';
import CandidateSignup from './pages/CandidateSignup';
import CandidateLogin from './pages/CandidateLogin';
import CandidateDashboard from './pages/CandidateDashboard';
import RecruiterSignup from './pages/RecruiterSignup';
import RecruiterLogin from './pages/RecruiterLogin';
import RecruiterDashboard from './pages/RecruiterDashboard';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import MasterAdminDashboard from './pages/MasterAdminDashboard';
import PostJob from './pages/PostJob';
import MyJobs from './pages/MyJobs';
import JobDetails from './pages/JobDetails';
import CandidateProfile from './pages/CandidateProfile';
import JobApplicants from './pages/JobApplicants';
import ContactCandidate from './pages/ContactCandidate';
import SubscriptionPlans from './pages/SubscriptionPlans';
import AdminSubscriptionManagement from './pages/AdminSubscriptionManagement';
import SubscriptionManagement from './pages/SubscriptionManagement';
import SubscriptionPlanManagement from './pages/SubscriptionPlanManagement';
import RecruiterSubscriptionPlans from './pages/RecruiterSubscriptionPlans';
import RecruiterViewCandidates from './pages/RecruiterViewCandidates';
import ShortlistedCandidates from './pages/ShortlistedCandidates';
import AdminManagement from './pages/AdminManagement';
import AdminUsers from './pages/AdminUsers';
import AdminJobs from './pages/AdminJobs';
import DatabaseViewer from './pages/DatabaseViewer';
import SubscriptionDetails from './pages/SubscriptionDetails';
import Jobs from './pages/Jobs';
import RecruiterManagement from './pages/RecruiterManagement';

function App() {
  return (
    <Router>
      <div className="App">
        <Toaster position="top-right" richColors />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          
          {/* Candidate Routes */}
          <Route path="/signup" element={<CandidateSignup />} />
          <Route path="/login" element={<CandidateLogin />} />
          <Route path="/candidate/dashboard" element={<CandidateDashboard />} />
          <Route path="/candidate/profile/:candidateId?" element={<CandidateProfile />} />
          
          {/* Recruiter Routes */}
          <Route path="/recruiter/signup" element={<RecruiterSignup />} />
          <Route path="/recruiter/login" element={<RecruiterLogin />} />
          <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
          <Route path="/recruiter/profile/:recruiterId" element={<div className="min-h-screen flex items-center justify-center">Recruiter Profile - Coming Soon</div>} />
          <Route path="/recruiter/view-candidates" element={<RecruiterViewCandidates />} />
          <Route path="/recruiter/shortlisted-candidates" element={<ShortlistedCandidates />} />
          
          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/management" element={<AdminManagement />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/recruiter-management" element={<RecruiterManagement />} />
          <Route path="/admin/jobs" element={<AdminJobs />} />
          <Route path="/admin/database-viewer" element={<DatabaseViewer />} />
          <Route path="/admin/profile/:adminId" element={<div className="min-h-screen flex items-center justify-center">Admin Profile - Coming Soon</div>} />
          <Route path="/master-admin/dashboard" element={<MasterAdminDashboard />} />
          
          {/* Job Management Routes */}
          <Route path="/post-job" element={<PostJob />} />
          <Route path="/my-jobs" element={<MyJobs />} />
          <Route path="/recruiter/my-jobs" element={<MyJobs />} />
          <Route path="/job/:jobId" element={<JobDetails />} />
          <Route path="/job/:jobId/applicants" element={<JobApplicants />} />
          <Route path="/contact-candidate" element={<ContactCandidate />} />
          
          {/* Subscription Routes */}
          <Route path="/subscription/plans" element={<SubscriptionPlans />} />
          <Route path="/admin/subscription-management" element={<AdminSubscriptionManagement />} />
          <Route path="/subscription-management" element={<SubscriptionManagement />} />
          <Route path="/subscription-plan-management" element={<SubscriptionPlanManagement />} />
          <Route path="/recruiter/subscription-plans" element={<RecruiterSubscriptionPlans />} />
          <Route path="/subscription/:id" element={<SubscriptionDetails />} />
          
          {/* Jobs Page */}
          <Route path="/jobs" element={<Jobs />} />
          
          {/* Candidates Page */}
          <Route path="/candidates" element={<div className="min-h-screen flex items-center justify-center">Candidates Page - Coming Soon</div>} />
          <Route path="/database-viewer" element={<DatabaseViewer />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App; 