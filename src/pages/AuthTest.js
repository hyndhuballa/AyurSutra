import React from 'react';
import { useAuth } from '../context/AuthContext';

const AuthTest = () => {
  const { user, loading, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-center">Authentication Test</h2>
        
        <div className="space-y-4">
          <div>
            <strong>Loading:</strong> {loading ? 'Yes' : 'No'}
          </div>
          
          <div>
            <strong>Is Authenticated:</strong> {isAuthenticated ? 'Yes' : 'No'}
          </div>
          
          <div>
            <strong>User Data:</strong>
            <pre className="mt-2 p-2 bg-gray-100 rounded text-sm overflow-auto">
              {user ? JSON.stringify(user, null, 2) : 'null'}
            </pre>
          </div>
          
          <div>
            <strong>LocalStorage Token:</strong> {localStorage.getItem('token') ? 'Present' : 'Not Present'}
          </div>
          
          <div>
            <strong>LocalStorage User:</strong>
            <pre className="mt-2 p-2 bg-gray-100 rounded text-sm overflow-auto">
              {localStorage.getItem('user') || 'null'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthTest;