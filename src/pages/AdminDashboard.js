import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
  BuildingOfficeIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  DocumentArrowDownIcon,
  HomeIcon,
  UserGroupIcon,
  CurrencyRupeeIcon,
  ArrowTrendingUpIcon
} from '@heroicons/react/24/outline';

// Import admin components
import CenterReports from '../components/admin/CenterReports';
import TherapyAnalytics from '../components/admin/TherapyAnalytics';
import ComplianceChecks from '../components/admin/ComplianceChecks';
import DataExport from '../components/admin/DataExport';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setDashboardStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: HomeIcon },
    { id: 'centers', name: 'Center Reports', icon: BuildingOfficeIcon },
    { id: 'analytics', name: 'Therapy Analytics', icon: ChartBarIcon },
    { id: 'compliance', name: 'Compliance Checks', icon: ClipboardDocumentListIcon },
    { id: 'export', name: 'Data Export', icon: DocumentArrowDownIcon }
  ];

  const formatCurrency = (value) => `₹${value?.toLocaleString() || 0}`;

  const renderTabContent = () => {
    switch (activeTab) {
      case 'centers':
        return <CenterReports />;
      case 'analytics':
        return <TherapyAnalytics />;
      case 'compliance':
        return <ComplianceChecks />;
      case 'export':
        return <DataExport />;
      default:
        return renderOverview();
    }
  };

  const renderOverview = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      );
    }

    const stats = [
      {
        title: 'Total Centers',
        value: dashboardStats?.overview?.totalCenters || 0,
        change: `${dashboardStats?.overview?.verifiedCenters || 0} verified`,
        color: 'bg-blue-500',
        icon: BuildingOfficeIcon
      },
      {
        title: 'Active Therapists',
        value: dashboardStats?.overview?.activeTherapists || 0,
        change: `${dashboardStats?.overview?.activePatients || 0} active patients`,
        color: 'bg-green-500',
        icon: UserGroupIcon
      },
      {
        title: 'Total Appointments',
        value: dashboardStats?.overview?.totalAppointments || 0,
        change: 'This month',
        color: 'bg-purple-500',
        icon: ChartBarIcon
      },
      {
        title: 'Monthly Revenue',
        value: formatCurrency(dashboardStats?.overview?.totalRevenue),
        change: '+18% from last month',
        color: 'bg-orange-500',
        icon: CurrencyRupeeIcon
      }
    ];

    return (
      <div className="space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="bg-white rounded-lg shadow-md p-6"
            >
              <div className="flex items-center">
                <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-2xl font-bold text-gray-900">
                    {stat.value}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {stat.title}
                  </p>
                  <p className="text-xs text-green-600">
                    {stat.change}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-lg shadow-md p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Compliance Overview</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Compliant Centers</span>
                <span className="text-sm font-semibold text-green-600">
                  {dashboardStats?.overview?.verifiedCenters || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Pending Issues</span>
                <span className="text-sm font-semibold text-red-600">
                  {dashboardStats?.overview?.complianceIssues || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Pending Approvals</span>
                <span className="text-sm font-semibold text-yellow-600">
                  {dashboardStats?.overview?.pendingApprovals || 0}
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-lg shadow-md p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">User Distribution</h3>
            <div className="space-y-3">
              {dashboardStats?.distributions?.userDistribution?.map((dist, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 capitalize">{dist._id}s</span>
                  <span className="text-sm font-semibold text-gray-900">{dist.count}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white rounded-lg shadow-md p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Feedback</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Needs Attention</span>
                <span className="text-sm font-semibold text-red-600">
                  {dashboardStats?.overview?.recentFeedback || 0}
                </span>
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <ArrowTrendingUpIcon className="h-4 w-4 mr-2 text-green-500" />
                <span>Overall satisfaction improving</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white rounded-lg shadow-md p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => setActiveTab('centers')}
              className="p-4 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-center"
            >
              <BuildingOfficeIcon className="h-6 w-6 mx-auto mb-2" />
              <span className="text-sm font-medium">View Centers</span>
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className="p-4 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors text-center"
            >
              <ChartBarIcon className="h-6 w-6 mx-auto mb-2" />
              <span className="text-sm font-medium">View Analytics</span>
            </button>
            <button
              onClick={() => setActiveTab('compliance')}
              className="p-4 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors text-center"
            >
              <ClipboardDocumentListIcon className="h-6 w-6 mx-auto mb-2" />
              <span className="text-sm font-medium">Check Compliance</span>
            </button>
            <button
              onClick={() => setActiveTab('export')}
              className="p-4 bg-orange-50 text-orange-700 rounded-lg hover:bg-orange-100 transition-colors text-center"
            >
              <DocumentArrowDownIcon className="h-6 w-6 mx-auto mb-2" />
              <span className="text-sm font-medium">Export Data</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  };

  return (
    <div className="min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">
              Admin Dashboard
            </h1>
            <p className="text-gray-600 mt-2">
              Welcome back, {user?.firstName || user?.name}! Here's what's happening with your platform.
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="mb-8">
            <nav className="flex space-x-8 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center px-3 py-2 text-sm font-medium rounded-md whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <tab.icon className="h-5 w-5 mr-2" />
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="min-h-[600px]">
            {renderTabContent()}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminDashboard;