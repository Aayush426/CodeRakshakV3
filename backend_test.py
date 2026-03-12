#!/usr/bin/env python3
import requests
import sys
import json
import time
from datetime import datetime

class CodeRakshakAPITester:
    def __init__(self, base_url="https://qa-workspace-hub.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.project_id = None
        self.headers = {'Content-Type': 'application/json'}

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   {method} {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=self.headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files)
                else:
                    response = requests.post(url, json=data, headers=self.headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=self.headers)
            elif method == 'DELETE':
                if data:
                    response = requests.delete(url, json=data, headers=self.headers)
                else:
                    response = requests.delete(url, headers=self.headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                return True, response.json() if response.text else {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                if response.text:
                    print(f"   Response: {response.text[:500]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test basic health endpoints"""
        print("\n=== HEALTH CHECK ===")
        
        # Test root endpoint
        success, _ = self.run_test(
            "Root API endpoint",
            "GET",
            "",
            200
        )
        
        # Test health endpoint
        success, _ = self.run_test(
            "Health check endpoint",
            "GET",
            "health",
            200
        )
        
        return success

    def test_project_crud(self):
        """Test project CRUD operations"""
        print("\n=== PROJECT CRUD OPERATIONS ===")
        
        # Create project
        project_data = {
            "name": f"Test Project {datetime.now().strftime('%H%M%S')}",
            "description": "Test project for automated testing",
            "repo_url": "https://github.com/expressjs/express.git"
        }
        
        success, response = self.run_test(
            "Create project",
            "POST",
            "projects",
            200,
            data=project_data
        )
        
        if success and 'id' in response:
            self.project_id = response['id']
            print(f"   Created project ID: {self.project_id}")
        else:
            print("❌ Failed to create project - stopping tests")
            return False

        # List all projects
        success, response = self.run_test(
            "List projects",
            "GET",
            "projects",
            200
        )
        
        # Get single project
        success, response = self.run_test(
            "Get single project",
            "GET",
            f"projects/{self.project_id}",
            200
        )
        
        return success

    def test_repository_operations(self):
        """Test repository cloning and management"""
        print("\n=== REPOSITORY OPERATIONS ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping repo tests")
            return False
            
        # Clone repository
        clone_data = {
            "project_id": self.project_id,
            "repo_url": "https://github.com/expressjs/express.git"
        }
        
        success, response = self.run_test(
            "Clone repository",
            "POST",
            "repos/clone",
            200,
            data=clone_data
        )
        
        if success:
            print("   Repository cloned successfully")
            # Wait a moment for clone to complete
            time.sleep(2)
        
        # Get repository status
        success, response = self.run_test(
            "Get repository status",
            "GET",
            f"repos/status/{self.project_id}",
            200
        )
        
        # Test pull (should work if clone succeeded)
        pull_data = {
            "project_id": self.project_id
        }
        
        success, response = self.run_test(
            "Pull repository",
            "POST",
            "repos/pull",
            200,
            data=pull_data
        )
        
        return success

    def test_workspace_operations(self):
        """Test workspace file operations"""
        print("\n=== WORKSPACE OPERATIONS ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping workspace tests")
            return False
            
        # Get workspace overview
        success, response = self.run_test(
            "Get workspace overview",
            "GET",
            f"workspace/{self.project_id}/overview",
            200
        )
        
        # Get workspace files (repo source)
        success, response = self.run_test(
            "Get workspace files (repo)",
            "GET",
            f"workspace/{self.project_id}/files?source=repo",
            200
        )
        
        # Try to get README.md content (common file)
        success, response = self.run_test(
            "Get README.md content",
            "GET",
            f"workspace/{self.project_id}/files/README.md?source=repo",
            200
        )
        
        return success

    def test_dependency_scanning(self):
        """Test dependency scanning"""
        print("\n=== DEPENDENCY SCANNING ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping dependency tests")
            return False
            
        # Get dependencies
        success, response = self.run_test(
            "Get project dependencies",
            "GET",
            f"projects/{self.project_id}/dependencies",
            200
        )
        
        return success

    def test_activity_and_reports(self):
        """Test activity logging and reports"""
        print("\n=== ACTIVITY & REPORTS ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping activity tests")
            return False
            
        # Get activity log
        success, response = self.run_test(
            "Get project activity",
            "GET",
            f"projects/{self.project_id}/activity",
            200
        )
        
        # Get reports
        success, response = self.run_test(
            "Get project reports",
            "GET",
            f"projects/{self.project_id}/reports",
            200
        )
        
        return success

    def test_file_upload(self):
        """Test file upload functionality"""
        print("\n=== FILE UPLOAD ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping upload tests")
            return False
            
        # Create a small test file
        test_content = "console.log('Hello from test file');\n"
        files = {'file': ('test.js', test_content, 'application/javascript')}
        
        success, response = self.run_test(
            "Upload test file",
            "POST",
            f"projects/{self.project_id}/upload",
            200,
            files=files
        )
        
        return success

    def test_workspace_cleanup(self):
        """Test workspace cleanup operations"""
        print("\n=== WORKSPACE CLEANUP ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping cleanup tests")
            return False
            
        # Test cleaning scans only
        cleanup_data = {
            "clear_scans": True,
            "clear_reports": False,
            "reset_workspace": False
        }
        
        success, response = self.run_test(
            "Clean workspace scans",
            "DELETE",
            f"workspace/{self.project_id}/clean",
            200,
            data=cleanup_data
        )
        
        return success

    def test_project_deletion(self):
        """Test project deletion (cleanup)"""
        print("\n=== PROJECT DELETION ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping deletion test")
            return False
            
        success, response = self.run_test(
            "Delete project and workspace",
            "DELETE",
            f"projects/{self.project_id}",
            200
        )
        
        return success

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting CodeRakshak API Tests")
        print(f"Backend URL: {self.base_url}")
        print("=" * 60)
        
        # Run tests in order
        tests = [
            self.test_health_check,
            self.test_project_crud,
            self.test_repository_operations,
            self.test_workspace_operations,
            self.test_dependency_scanning,
            self.test_activity_and_reports,
            self.test_file_upload,
            self.test_workspace_cleanup,
            self.test_project_deletion
        ]
        
        for test in tests:
            try:
                test()
            except Exception as e:
                print(f"❌ Test {test.__name__} failed with exception: {e}")
        
        # Print results
        print("\n" + "=" * 60)
        print(f"📊 RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"Success rate: {success_rate:.1f}%")
        
        if success_rate >= 80:
            print("✅ Backend tests mostly passing")
            return 0
        else:
            print("❌ Backend tests failing")
            return 1

def main():
    tester = CodeRakshakAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())