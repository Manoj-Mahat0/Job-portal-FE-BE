import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { 
  Database, 
  Users, 
  Briefcase, 
  Building, 
  User, 
  FileText, 
  CreditCard, 
  Eye,
  ArrowLeft,
  RefreshCw,
  Download
} from 'lucide-react';
import { ApiService } from '../api/api';

interface DatabaseData {
  candidates: any[];
  recruiters: any[];
  jobs: any[];
  applications: any[];
  subscriptions: any[];
  subscriptionPlans: any[];
  admins: any[];
  candidateViews: any[];
}

const DatabaseViewer: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<DatabaseData>({
    candidates: [],
    recruiters: [],
    jobs: [],
    applications: [],
    subscriptions: [],
    subscriptionPlans: [],
    admins: [],
    candidateViews: []
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('candidates');
  const [error, setError] = useState('');

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      setError('');

      // Load all data from different endpoints
      const [
        candidatesRes,
        recruitersRes,
        jobsRes,
        applicationsRes,
        subscriptionsRes,
        subscriptionPlansRes,
        adminsRes
      ] = await Promise.all([
        ApiService.getAllCandidates(),
        ApiService.getAllRecruiters(),
        ApiService.getAllJobs(),
        ApiService.getAllApplications(),
        ApiService.adminGetAllSubscriptions(),
        ApiService.getAllSubscriptionPlans(),
        ApiService.getAllAdmins()
      ]);

      setData({
        candidates: candidatesRes.data || [],
        recruiters: recruitersRes.data || [],
        jobs: jobsRes.data || [],
        applications: applicationsRes.data || [],
        subscriptions: subscriptionsRes.data || [],
        subscriptionPlans: subscriptionPlansRes.data || [],
        admins: adminsRes.data || [],
        candidateViews: [] // This would need a separate endpoint
      });
    } catch (err: any) {
      console.error('Error loading database data:', err);
      setError('Failed to load database data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const exportToCSV = (tableName: string, data: any[]) => {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          return typeof value === 'string' && value.includes(',') 
            ? `"${value}"` 
            : value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tableName}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: 'candidates', name: 'Candidates', icon: Users, count: data.candidates.length },
    { id: 'recruiters', name: 'Recruiters', icon: Building, count: data.recruiters.length },
    { id: 'jobs', name: 'Jobs', icon: Briefcase, count: data.jobs.length },
    { id: 'applications', name: 'Applications', icon: FileText, count: data.applications.length },
    { id: 'subscriptions', name: 'Subscriptions', icon: CreditCard, count: data.subscriptions.length },
    { id: 'subscriptionPlans', name: 'Subscription Plans', icon: Eye, count: data.subscriptionPlans.length },
    { id: 'admins', name: 'Admins', icon: User, count: data.admins.length }
  ];

  const renderTable = () => {
    const currentData = data[activeTab as keyof DatabaseData] || [];
    
    if (currentData.length === 0) {
      return (
        <div className="text-center py-12">
          <Database className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No data found</h3>
          <p className="text-gray-600">No records found in the {activeTab} table</p>
        </div>
      );
    }

    const headers = Object.keys(currentData[0]);
    
    return (
      <div className="overflow-x-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} ({currentData.length} records)
          </h3>
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportToCSV(activeTab, currentData)}
            className="flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </Button>
        </div>
        
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {headers.map((header) => (
                  <th
                    key={header}
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    {header.replace(/_/g, ' ')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentData.map((row, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  {headers.map((header) => (
                    <td
                      key={header}
                      className="px-6 py-4 whitespace-nowrap text-sm text-gray-900"
                    >
                      {header.includes('date') || header.includes('created_at') || header.includes('updated_at')
                        ? formatDate(row[header])
                        : header.includes('password') || header.includes('otp')
                        ? '***'
                        : typeof row[header] === 'boolean'
                        ? row[header] ? 'Yes' : 'No'
                        : row[header] || '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading database data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center text-primary-600 hover:text-primary-700"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </button>
              <div className="w-10 h-10 bg-gradient-to-r from-primary-600 to-purple-600 rounded-full flex items-center justify-center">
                <Database className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Database Viewer</h1>
                <p className="text-sm text-gray-600">View live data from all database tables</p>
              </div>
            </div>
            <Button onClick={loadAllData} className="flex items-center space-x-2">
              <RefreshCw className="w-4 h-4" />
              <span>Refresh Data</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`bg-white rounded-lg shadow-sm border p-4 cursor-pointer transition-all ${
                activeTab === tab.id ? 'ring-2 ring-primary-500 border-primary-500' : 'hover:shadow-md'
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{tab.name}</p>
                  <p className="text-2xl font-bold text-gray-900">{tab.count}</p>
                </div>
                <tab.icon className="w-8 h-8 text-gray-400" />
              </div>
            </div>
          ))}
        </div>

        {/* Table Content */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          {renderTable()}
        </div>
      </div>
    </div>
  );
};

export default DatabaseViewer;
