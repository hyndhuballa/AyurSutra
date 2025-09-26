const path = require('path');
const fs = require('fs');

console.log('🔍 Testing Server Configuration...\n');

// Test 1: Check environment file
console.log('1. Environment Configuration:');
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  console.log('✅ .env file exists');
  const envContent = fs.readFileSync(envPath, 'utf8');
  const envLines = envContent.split('\n').filter(line => line.trim());
  console.log(`✅ Found ${envLines.length} environment variables`);
  
  // Check critical variables
  const criticalVars = ['PORT', 'MONGODB_URI', 'JWT_SECRET'];
  criticalVars.forEach(varName => {
    const hasVar = envLines.some(line => line.startsWith(varName + '='));
    console.log(`${hasVar ? '✅' : '❌'} ${varName}: ${hasVar ? 'Configured' : 'Missing'}`);
  });
} else {
  console.log('❌ .env file not found');
}

// Test 2: Check package.json
console.log('\n2. Package Configuration:');
const packagePath = path.join(__dirname, 'package.json');
if (fs.existsSync(packagePath)) {
  console.log('✅ package.json exists');
  const pkg = require('./package.json');
  console.log(`✅ Main file: ${pkg.main}`);
  console.log(`✅ Start script: ${pkg.scripts.start}`);
} else {
  console.log('❌ package.json not found');
}

// Test 3: Check server file
console.log('\n3. Server File:');
const serverPath = path.join(__dirname, 'server_new.js');
if (fs.existsSync(serverPath)) {
  console.log('✅ server_new.js exists');
  const serverContent = fs.readFileSync(serverPath, 'utf8');
  
  // Check for key imports and configurations
  const checks = [
    { pattern: /require\(['"]express['"]\)/, name: 'Express import' },
    { pattern: /require\(['"]mongoose['"]\)/, name: 'Mongoose import' },
    { pattern: /require\(['"]socket\.io['"]\)/, name: 'Socket.IO import' },
    { pattern: /require\(['"]node-cron['"]\)/, name: 'Node-cron import' },
    { pattern: /app\.use\(['"]\/api\/auth['"]/, name: 'Auth routes' },
    { pattern: /app\.use\(['"]\/api\/admin['"]/, name: 'Admin routes' },
  ];
  
  checks.forEach(check => {
    const hasPattern = check.pattern.test(serverContent);
    console.log(`${hasPattern ? '✅' : '❌'} ${check.name}`);
  });
} else {
  console.log('❌ server_new.js not found');
}

// Test 4: Check required directories
console.log('\n4. Directory Structure:');
const requiredDirs = [
  'models',
  'routes', 
  'controllers',
  'middleware',
  'services',
  'api'
];

requiredDirs.forEach(dir => {
  const dirPath = path.join(__dirname, dir);
  const exists = fs.existsSync(dirPath);
  console.log(`${exists ? '✅' : '❌'} ${dir}/ directory`);
  
  if (exists) {
    const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.js'));
    console.log(`    └─ ${files.length} JavaScript files`);
  }
});

// Test 5: Check node_modules
console.log('\n5. Dependencies:');
const nodeModulesPath = path.join(__dirname, 'node_modules');
if (fs.existsSync(nodeModulesPath)) {
  console.log('✅ node_modules exists');
  
  const criticalPackages = [
    'express', 'mongoose', 'socket.io', 
    'node-cron', 'jsonwebtoken', 'bcryptjs'
  ];
  
  criticalPackages.forEach(pkg => {
    const pkgPath = path.join(nodeModulesPath, pkg);
    const exists = fs.existsSync(pkgPath);
    console.log(`${exists ? '✅' : '❌'} ${pkg}`);
  });
} else {
  console.log('❌ node_modules not found - Run npm install');
}

console.log('\n🎯 Configuration Test Complete!');
console.log('\nNext Steps:');
console.log('1. Set up MongoDB (see SETUP_DATABASE.md)');
console.log('2. Run: npm start');
console.log('3. Test endpoints when database is connected');
