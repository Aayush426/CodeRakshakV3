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

    def test_qa_code_stats(self):
        """Test QA code statistics endpoint"""
        print("\n=== QA CODE STATISTICS ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping code stats tests")
            return False
            
        success, response = self.run_test(
            "Get code statistics",
            "GET",
            f"projects/{self.project_id}/code-stats",
            200
        )
        
        if success and response:
            print(f"   Total files: {response.get('total_files', 'N/A')}")
            print(f"   Total lines: {response.get('total_lines', 'N/A')}")
            print(f"   File types: {len(response.get('file_types', []))}")
            print(f"   Largest files: {len(response.get('largest_files', []))}")
        
        return success

    def test_qa_todo_scan(self):
        """Test QA TODO/FIXME scanner"""
        print("\n=== QA TODO/FIXME SCANNER ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping TODO scan tests")
            return False
            
        success, response = self.run_test(
            "Scan for TODO/FIXME annotations",
            "GET",
            f"projects/{self.project_id}/todo-scan",
            200
        )
        
        if success and response:
            print(f"   Total findings: {response.get('total', 'N/A')}")
            print(f"   By tag: {response.get('by_tag', {})}")
            print(f"   By priority: {response.get('by_priority', {})}")
        
        return success

    def test_qa_secret_scan(self):
        """Test QA secret scanner"""
        print("\n=== QA SECRET SCANNER ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping secret scan tests")
            return False
            
        success, response = self.run_test(
            "Scan for secrets and credentials",
            "GET",
            f"projects/{self.project_id}/secret-scan",
            200
        )
        
        if success and response:
            print(f"   Total findings: {response.get('total', 'N/A')}")
            print(f"   By severity: {response.get('by_severity', {})}")
        
        return success

    def test_qa_code_search(self):
        """Test QA code search functionality"""
        print("\n=== QA CODE SEARCH ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping code search tests")
            return False
            
        success, response = self.run_test(
            "Search for 'middleware' in code",
            "GET",
            f"projects/{self.project_id}/search?q=middleware",
            200
        )
        
        if success and response:
            print(f"   Total results: {response.get('total', 'N/A')}")
            print(f"   Query: {response.get('query', 'N/A')}")
            print(f"   Truncated: {response.get('truncated', False)}")
        
        return success

    def test_qa_test_coverage(self):
        """Test QA test coverage detection"""
        print("\n=== QA TEST COVERAGE DETECTION ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping test coverage tests")
            return False
            
        success, response = self.run_test(
            "Detect test files and coverage",
            "GET",
            f"projects/{self.project_id}/test-coverage",
            200
        )
        
        if success and response:
            print(f"   Test file count: {response.get('test_file_count', 'N/A')}")
            print(f"   Source file count: {response.get('source_file_count', 'N/A')}")
            print(f"   Test ratio: {response.get('test_ratio', 'N/A')}%")
            print(f"   Has tests: {response.get('has_tests', False)}")
        
        return success

    def test_qa_notes_crud(self):
        """Test QA Notes CRUD operations"""
        print("\n=== QA NOTES CRUD ===")
        
        if not self.project_id:
            print("❌ No project ID available - skipping notes tests")
            return False
            
        note_id = None
        
        # Create a QA note
        note_data = {
            "title": "Test QA Finding",
            "content": "This is a test QA finding for automated testing",
            "severity": "medium",
            "category": "bug",
            "file_path": "test/example.js",
            "line_number": 42
        }
        
        success, response = self.run_test(
            "Create QA note",
            "POST",
            f"projects/{self.project_id}/notes",
            200,
            data=note_data
        )
        
        if success and response.get('id'):
            note_id = response['id']
            print(f"   Created note ID: {note_id}")
        else:
            return False
        
        # List all QA notes
        success, response = self.run_test(
            "List QA notes",
            "GET",
            f"projects/{self.project_id}/notes",
            200
        )
        
        if success and response:
            print(f"   Total notes: {response.get('total', 'N/A')}")
        
        # Update note status
        update_data = {"status": "in_progress"}
        
        success, response = self.run_test(
            "Update QA note status",
            "PUT",
            f"projects/{self.project_id}/notes/{note_id}",
            200,
            data=update_data
        )
        
        # Delete the note
        success, response = self.run_test(
            "Delete QA note",
            "DELETE",
            f"projects/{self.project_id}/notes/{note_id}",
            200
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
            self.test_qa_code_stats,
            self.test_qa_todo_scan,
            self.test_qa_secret_scan,
            self.test_qa_code_search,
            self.test_qa_test_coverage,
            self.test_qa_notes_crud,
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