import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  DocumentArrowDownIcon,
  CalendarIcon,
  ChartBarIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const DataExport = () => {
  const [loading, setLoading] = useState(false);
  const [exportType, setExportType] = useState('csv');
  const [dataType, setDataType] = useState('centers');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  const exportOptions = [
    {
      id: 'centers',
      name: 'Center Reports',
      description: 'Export center information, statistics, and compliance data',
      icon: BuildingOfficeIcon,
      color: 'bg-blue-500'
    },
    {
      id: 'appointments',
      name: 'Appointment Data',
      description: 'Export appointment bookings, status, and revenue data',
      icon: CalendarIcon,
      color: 'bg-green-500'
    },
    {
      id: 'users',
      name: 'User Analytics',
      description: 'Export user registration, activity, and demographic data',
      icon: UserGroupIcon,
      color: 'bg-purple-500'
    },
    {
      id: 'analytics',
      name: 'Therapy Analytics',
      description: 'Export therapy adoption, popularity, and performance metrics',
      icon: ChartBarIcon,
      color: 'bg-orange-500'
    },
    {
      id: 'compliance',
      name: 'Compliance Reports',
      description: 'Export compliance issues, audit results, and certification data',
      icon: ClipboardDocumentListIcon,
      color: 'bg-red-500'
    }
  ];

  const handleExport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type: dataType,
        format: exportType,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      });

      const response = await fetch(`/api/admin/export?${params}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        if (exportType === 'pdf') {
          // Handle PDF download
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${dataType}_report_${new Date().toISOString().split('T')[0]}.pdf`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        } else {
          // Handle CSV/JSON download
          const data = await response.json();
          downloadFile(data.data, `${dataType}_export_${new Date().toISOString().split('T')[0]}.${exportType}`);
        }
      } else {
        throw new Error('Export failed');
      }
    } catch (error) {
      console.error('Export error:', error);
      alert('Export failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = (data, filename) => {
    let content, mimeType;

    if (exportType === 'csv') {
      content = convertToCSV(data);
      mimeType = 'text/csv';
    } else {
      content = JSON.stringify(data, null, 2);
      mimeType = 'application/json';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const convertToCSV = (data) => {
    if (!Array.isArray(data) || data.length === 0) {
      return '';
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          // Handle nested objects and arrays
          if (typeof value === 'object' && value !== null) {
            return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
          }
          // Escape commas and quotes in strings
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value || '';
        }).join(',')
      )
    ].join('\n');

    return csvContent;
  };

  const generatePDFReport = async () => {
    setLoading(true);
    try {
      // Create a temporary div with the report content
      const reportDiv = document.createElement('div');
      reportDiv.style.position = 'absolute';
      reportDiv.style.left = '-9999px';
      reportDiv.style.width = '800px';
      reportDiv.style.backgroundColor = 'white';
      reportDiv.style.padding = '20px';
      
      // Add report content
      reportDiv.innerHTML = `
        <div style="font-family: Arial, sans-serif;">
          <h1 style="color: #1f2937; margin-bottom: 20px;">AyurSutra ${exportOptions.find(opt => opt.id === dataType)?.name} Report</h1>
          <p style="color: #6b7280; margin-bottom: 20px;">Generated on: ${new Date().toLocaleDateString()}</p>
          <p style="color: #6b7280; margin-bottom: 30px;">Date Range: ${dateRange.startDate} to ${dateRange.endDate}</p>
          
          <div style="margin-bottom: 30px;">
            <h2 style="color: #374151; margin-bottom: 15px;">Report Summary</h2>
            <p style="color: #6b7280;">This report contains ${dataType} data for the specified date range.</p>
          </div>
          
          <div style="border-top: 1px solid #e5e7eb; padding-top: 20px;">
            <p style="color: #9ca3af; font-size: 12px;">Generated by AyurSutra Admin Dashboard</p>
          </div>
        </div>
      `;
      
      document.body.appendChild(reportDiv);
      
      // Convert to canvas and then to PDF
      const canvas = await html2canvas(reportDiv, {
        backgroundColor: '#ffffff',
        scale: 2
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF();
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`${dataType}_report_${new Date().toISOString().split('T')[0]}.pdf`);
      
      // Clean up
      document.body.removeChild(reportDiv);
      
    } catch (error) {
      console.error('PDF generation error:', error);
      alert('PDF generation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Data Export</h2>
      </div>

      {/* Export Configuration */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Export Configuration</h3>
        
        {/* Date Range */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Export Format */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Export Format</label>
          <div className="flex space-x-4">
            <label className="flex items-center">
              <input
                type="radio"
                value="csv"
                checked={exportType === 'csv'}
                onChange={(e) => setExportType(e.target.value)}
                className="mr-2"
              />
              <span>CSV</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="json"
                checked={exportType === 'json'}
                onChange={(e) => setExportType(e.target.value)}
                className="mr-2"
              />
              <span>JSON</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="pdf"
                checked={exportType === 'pdf'}
                onChange={(e) => setExportType(e.target.value)}
                className="mr-2"
              />
              <span>PDF</span>
            </label>
          </div>
        </div>
      </div>

      {/* Data Type Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {exportOptions.map((option, index) => (
          <motion.div
            key={option.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className={`bg-white rounded-lg shadow-md p-6 cursor-pointer border-2 transition-all ${
              dataType === option.id 
                ? 'border-indigo-500 ring-2 ring-indigo-200' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => setDataType(option.id)}
          >
            <div className="flex items-center mb-4">
              <div className={`p-3 ${option.color} rounded-lg`}>
                <option.icon className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">{option.name}</h3>
              </div>
            </div>
            <p className="text-sm text-gray-600">{option.description}</p>
          </motion.div>
        ))}
      </div>

      {/* Export Actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Ready to Export</h3>
            <p className="text-sm text-gray-600">
              Export {exportOptions.find(opt => opt.id === dataType)?.name.toLowerCase()} as {exportType.toUpperCase()} 
              from {dateRange.startDate} to {dateRange.endDate}
            </p>
          </div>
          
          <div className="flex space-x-3">
            {exportType === 'pdf' ? (
              <button
                onClick={generatePDFReport}
                disabled={loading}
                className="flex items-center px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
                )}
                {loading ? 'Generating PDF...' : 'Generate PDF Report'}
              </button>
            ) : (
              <button
                onClick={handleExport}
                disabled={loading}
                className="flex items-center px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
                )}
                {loading ? 'Exporting...' : `Export ${exportType.toUpperCase()}`}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Export History */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Exports</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <DocumentArrowDownIcon className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="font-medium text-gray-900">Center Reports - CSV</p>
                <p className="text-sm text-gray-600">Exported on {new Date().toLocaleDateString()}</p>
              </div>
            </div>
            <span className="text-sm text-green-600 font-medium">Completed</span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <DocumentArrowDownIcon className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="font-medium text-gray-900">Appointment Data - JSON</p>
                <p className="text-sm text-gray-600">Exported on {new Date(Date.now() - 24 * 60 * 60 * 1000).toLocaleDateString()}</p>
              </div>
            </div>
            <span className="text-sm text-green-600 font-medium">Completed</span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <DocumentArrowDownIcon className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="font-medium text-gray-900">Therapy Analytics - PDF</p>
                <p className="text-sm text-gray-600">Exported on {new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toLocaleDateString()}</p>
              </div>
            </div>
            <span className="text-sm text-green-600 font-medium">Completed</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataExport;