import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  MapPinIcon, 
  UserGroupIcon, 
  CheckCircleIcon, 
  ClockIcon,
  EyeIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

const CenterReports = () => {
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCenter, setSelectedCenter] = useState(null);

  useEffect(() => {
    fetchCenterReports();
  }, [searchTerm, statusFilter]);

  const fetchCenterReports = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter !== 'all') params.append('status', statusFilter);

      const response = await fetch(`/api/admin/centers/reports?${params}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setCenters(data.data.centers);
      }
    } catch (error) {
      console.error('Error fetching center reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'compliant': return 'bg-green-100 text-green-800';
      case 'non-compliant': return 'bg-red-100 text-red-800';
      case 'under-review': return 'bg-yellow-100 text-yellow-800';
      case 'pending': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const CenterDetailModal = ({ center, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{center.name}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
            <div className="space-y-2">
              <p><span className="font-medium">Registration:</span> {center.registrationNumber}</p>
              <p><span className="font-medium">Email:</span> {center.contactInfo?.email}</p>
              <p><span className="font-medium">Phone:</span> {center.contactInfo?.phone}</p>
              <p><span className="font-medium">Address:</span> {center.fullAddress}</p>
              <p><span className="font-medium">Established:</span> {center.establishedYear}</p>
            </div>
          </div>

          {/* Statistics */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Statistics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-sm text-blue-600">Total Patients</p>
                <p className="text-2xl font-bold text-blue-900">{center.statistics?.totalPatients || 0}</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-sm text-green-600">Active Therapists</p>
                <p className="text-2xl font-bold text-green-900">{center.therapists?.length || 0}</p>
              </div>
              <div className="bg-purple-50 p-3 rounded-lg">
                <p className="text-sm text-purple-600">Total Appointments</p>
                <p className="text-2xl font-bold text-purple-900">{center.analytics?.appointments?.totalAppointments || 0}</p>
              </div>
              <div className="bg-orange-50 p-3 rounded-lg">
                <p className="text-sm text-orange-600">Monthly Revenue</p>
                <p className="text-2xl font-bold text-orange-900">₹{center.analytics?.revenue?.monthlyRevenue || 0}</p>
              </div>
            </div>
          </div>

          {/* Compliance Status */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Compliance Status</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span>Overall Status:</span>
                <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(center.complianceStatus?.overallStatus)}`}>
                  {center.complianceStatus?.overallStatus || 'pending'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Compliance Score:</span>
                <span className="font-semibold">{center.complianceStatus?.complianceScore || 0}/100</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last Audit:</span>
                <span>{center.complianceStatus?.lastAuditDate ? new Date(center.complianceStatus.lastAuditDate).toLocaleDateString() : 'Never'}</span>
              </div>
            </div>
          </div>

          {/* Services */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Services Offered</h3>
            <div className="flex flex-wrap gap-2">
              {center.servicesOffered?.map((service, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-indigo-100 text-indigo-800 rounded-full text-xs"
                >
                  {service.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Therapists */}
        {center.therapists && center.therapists.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Active Therapists</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {center.therapists.map((therapist, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold">
                      {therapist.firstName?.charAt(0)}{therapist.lastName?.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{therapist.firstName} {therapist.lastName}</p>
                    <p className="text-sm text-gray-600">{therapist.email}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Center Reports</h2>
        
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative">
            <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search centers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="compliant">Compliant</option>
            <option value="non-compliant">Non-Compliant</option>
            <option value="under-review">Under Review</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Centers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {centers.map((center, index) => (
          <motion.div
            key={center._id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold text-gray-900 truncate">{center.name}</h3>
              <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(center.complianceStatus?.overallStatus)}`}>
                {center.complianceStatus?.overallStatus || 'pending'}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center text-sm text-gray-600">
                <MapPinIcon className="h-4 w-4 mr-2" />
                <span className="truncate">{center.address?.city}, {center.address?.state}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center text-sm">
                  <UserGroupIcon className="h-4 w-4 mr-2 text-blue-500" />
                  <span>{center.statistics?.totalPatients || 0} Patients</span>
                </div>
                <div className="flex items-center text-sm">
                  <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500" />
                  <span>{center.therapists?.length || 0} Therapists</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Monthly Revenue:</span>
                <span className="font-semibold text-green-600">
                  ₹{center.analytics?.revenue?.monthlyRevenue || 0}
                </span>
              </div>

              {center.complianceStatus?.issues && center.complianceStatus.issues.length > 0 && (
                <div className="flex items-center text-sm text-red-600">
                  <ClockIcon className="h-4 w-4 mr-2" />
                  <span>{center.complianceStatus.issues.length} pending issues</span>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedCenter(center)}
              className="mt-4 w-full flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <EyeIcon className="h-4 w-4 mr-2" />
              View Details
            </button>
          </motion.div>
        ))}
      </div>

      {centers.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No centers found matching your criteria.</p>
        </div>
      )}

      {/* Center Detail Modal */}
      {selectedCenter && (
        <CenterDetailModal
          center={selectedCenter}
          onClose={() => setSelectedCenter(null)}
        />
      )}
    </div>
  );
};

export default CenterReports;