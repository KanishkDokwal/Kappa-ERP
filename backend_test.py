#!/usr/bin/env python3
"""
Backend API Testing for Kappa Australia B2B Apparel Dashboard
Tests all authentication, products, orders, schema, and PDF generation endpoints
"""

import requests
import sys
import json
from datetime import datetime

class KappaAPITester:
    def __init__(self, base_url="https://kappa-erp-bridge.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_base = f"{base_url}/api"
        self.tokens = {}  # Store tokens for different roles
        self.users = {}   # Store user info for different roles
        self.test_data = {}  # Store test data (products, orders, etc.)
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status=200, data=None, headers=None, token=None):
        """Run a single API test"""
        url = f"{self.api_base}{endpoint}"
        req_headers = {'Content-Type': 'application/json'}
        if headers:
            req_headers.update(headers)
        if token:
            req_headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=req_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=req_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=req_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=req_headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                print(f"✅ PASS - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ FAIL - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except requests.exceptions.RequestException as e:
            print(f"❌ FAIL - Network Error: {str(e)}")
            return False, {}
        except Exception as e:
            print(f"❌ FAIL - Unexpected Error: {str(e)}")
            return False, {}

    def test_seed_database(self):
        """Test seeding demo data"""
        print("\n📦 Testing Database Seeding...")
        success, response = self.run_test(
            "Seed Database", "POST", "/seed", 200
        )
        if success:
            print(f"   Seed result: {response.get('message', 'No message')}")
        return success

    def test_authentication(self):
        """Test authentication for all roles"""
        print("\n🔐 Testing Authentication...")
        
        # Demo users from the seeded data
        demo_users = [
            {"email": "client@kappa.com", "password": "client123", "role": "CLIENT"},
            {"email": "admin@kappa.com", "password": "admin123", "role": "ADMIN"},
            {"email": "dev@kappa.com", "password": "dev123", "role": "DEVELOPER"}
        ]
        
        for user_data in demo_users:
            role = user_data["role"]
            success, response = self.run_test(
                f"Login {role}", "POST", "/auth/login", 200, 
                {"email": user_data["email"], "password": user_data["password"]}
            )
            
            if success and 'token' in response:
                self.tokens[role] = response['token']
                self.users[role] = response['user']
                print(f"   {role} token obtained: {response['token'][:20]}...")
            else:
                print(f"   Failed to get {role} token")
                return False
        
        return len(self.tokens) == 3

    def test_auth_me(self):
        """Test /auth/me endpoint for each role"""
        print("\n👤 Testing Auth /me endpoint...")
        
        for role, token in self.tokens.items():
            success, response = self.run_test(
                f"Get {role} Profile", "GET", "/auth/me", 200, token=token
            )
            if success:
                print(f"   {role} profile: {response.get('name', 'N/A')} ({response.get('role', 'N/A')})")

    def test_products_api(self):
        """Test products API (unauthenticated and authenticated)"""
        print("\n📦 Testing Products API...")
        
        # Test unauthenticated GET /products
        success, response = self.run_test(
            "Get Products (Unauthenticated)", "GET", "/products", 200
        )
        
        if success:
            products = response
            print(f"   Found {len(products)} products")
            if products:
                self.test_data['sample_product'] = products[0]
                print(f"   Sample product: {products[0].get('title', 'N/A')}")
        
        # Test authenticated product operations (ADMIN role required)
        if 'ADMIN' in self.tokens:
            admin_token = self.tokens['ADMIN']
            
            # Test create product
            new_product = {
                "title": "Test Product",
                "image": "https://images.unsplash.com/photo-1580089595767-98745d7025c5",
                "base_price": 99.99,
                "gary_id": "TEST-001",
                "bin_location": "TEST-BIN",
                "metadata": {"test_key": "test_value"}
            }
            
            success, response = self.run_test(
                "Create Product (ADMIN)", "POST", "/products", 200, 
                new_product, token=admin_token
            )
            
            if success:
                self.test_data['created_product'] = response
                product_id = response.get('id')
                print(f"   Created product ID: {product_id}")
                
                # Test update product
                update_data = {"base_price": 120.00}
                self.run_test(
                    "Update Product (ADMIN)", "PUT", f"/products/{product_id}", 200,
                    update_data, token=admin_token
                )
                
                # Test get single product
                self.run_test(
                    "Get Single Product", "GET", f"/products/{product_id}", 200
                )
                
                # Test delete product
                self.run_test(
                    "Delete Product (ADMIN)", "DELETE", f"/products/{product_id}", 200,
                    token=admin_token
                )
        
        # Test unauthorized access (CLIENT trying to create product)
        if 'CLIENT' in self.tokens:
            client_token = self.tokens['CLIENT']
            self.run_test(
                "Create Product (CLIENT - Should Fail)", "POST", "/products", 403,
                {"title": "Unauthorized Product"}, token=client_token
            )

    def test_orders_api(self):
        """Test orders API"""
        print("\n📋 Testing Orders API...")
        
        if 'CLIENT' not in self.tokens or not self.test_data.get('sample_product'):
            print("   Skipping orders test - missing client token or products")
            return
        
        client_token = self.tokens['CLIENT']
        sample_product = self.test_data['sample_product']
        
        # Test create order
        order_data = {
            "po_number": f"TEST-PO-{datetime.now().strftime('%Y%m%d%H%M%S')}",
            "items": [{
                "product_id": sample_product['id'],
                "product_title": sample_product['title'],
                "gary_id": sample_product.get('gary_id', ''),
                "bin_location": sample_product.get('bin_location', ''),
                "sizes": {"M": 5, "L": 3, "XL": 2}
            }]
        }
        
        success, response = self.run_test(
            "Create Order (CLIENT)", "POST", "/orders", 200,
            order_data, token=client_token
        )
        
        if success:
            self.test_data['created_order'] = response
            order_id = response.get('id')
            print(f"   Created order ID: {order_id}")
            print(f"   Order total units: {response.get('total_units', 0)}")
            
            # Test get orders (CLIENT sees only their orders)
            self.run_test(
                "Get Orders (CLIENT)", "GET", "/orders", 200, token=client_token
            )
            
            # Test get single order
            self.run_test(
                "Get Single Order (CLIENT)", "GET", f"/orders/{order_id}", 200, token=client_token
            )
            
            # Test admin access to all orders
            if 'ADMIN' in self.tokens:
                admin_token = self.tokens['ADMIN']
                
                self.run_test(
                    "Get All Orders (ADMIN)", "GET", "/orders", 200, token=admin_token
                )
                
                # Test update order status
                self.run_test(
                    "Update Order Status (ADMIN)", "PUT", f"/orders/{order_id}/status", 200,
                    {"status": "CONFIRMED"}, token=admin_token
                )

    def test_pdf_generation(self):
        """Test PDF generation endpoints"""
        print("\n📄 Testing PDF Generation...")
        
        if 'ADMIN' not in self.tokens or not self.test_data.get('created_order'):
            print("   Skipping PDF test - missing admin token or test order")
            return
        
        admin_token = self.tokens['ADMIN']
        order_id = self.test_data['created_order']['id']
        
        # Test Gary PO PDF
        success, _ = self.run_test(
            "Generate Gary PO PDF", "GET", f"/orders/{order_id}/gary-po", 200, token=admin_token
        )
        
        # Test Pick Sheet PDF  
        self.run_test(
            "Generate Pick Sheet PDF", "GET", f"/orders/{order_id}/pick-sheet", 200, token=admin_token
        )
        
        # Test Gary CSV
        self.run_test(
            "Generate Gary CSV", "GET", f"/orders/{order_id}/gary-csv", 200, token=admin_token
        )

    def test_schema_api(self):
        """Test schema manager API"""
        print("\n🔧 Testing Schema API...")
        
        # Test get schema keys (authenticated)
        if 'DEVELOPER' in self.tokens:
            dev_token = self.tokens['DEVELOPER']
            
            success, response = self.run_test(
                "Get Schema Keys (DEVELOPER)", "GET", "/schema/keys", 200, token=dev_token
            )
            
            if success:
                print(f"   Found {len(response)} existing schema keys")
            
            # Test create new schema key
            new_key = {
                "key_name": "test_metadata_key",
                "key_type": "text", 
                "label": "Test Metadata Key",
                "required": False
            }
            
            success, response = self.run_test(
                "Create Schema Key (DEVELOPER)", "POST", "/schema/keys", 200,
                new_key, token=dev_token
            )
            
            if success:
                key_id = response.get('id')
                print(f"   Created schema key: {response.get('key_name')}")
                
                # Test delete schema key
                self.run_test(
                    "Delete Schema Key (DEVELOPER)", "DELETE", f"/schema/keys/{key_id}", 200,
                    token=dev_token
                )
        
        # Test unauthorized access (CLIENT trying to access schema)
        if 'CLIENT' in self.tokens:
            client_token = self.tokens['CLIENT']
            self.run_test(
                "Get Schema Keys (CLIENT - Should Fail)", "GET", "/schema/keys", 403, token=client_token
            )

    def test_stats_api(self):
        """Test dashboard stats API"""
        print("\n📊 Testing Stats API...")
        
        for role in ['ADMIN', 'DEVELOPER', 'CLIENT']:
            if role in self.tokens:
                success, response = self.run_test(
                    f"Get Stats ({role})", "GET", "/stats", 200, token=self.tokens[role]
                )
                
                if success:
                    print(f"   {role} stats: {response}")
                break

    def test_staff_summary_api(self):
        """Test Staff Summary Dashboard API"""
        print("\n👥 Testing Staff Summary API...")
        
        # Test with ADMIN role
        if 'ADMIN' in self.tokens:
            admin_token = self.tokens['ADMIN']
            
            # Test basic staff summary endpoint
            success, response = self.run_test(
                "Get Staff Summary (ADMIN)", "GET", "/staff/summary", 200, token=admin_token
            )
            
            if success:
                teams = response
                print(f"   Found {len(teams)} teams in staff summary")
                
                # Validate response structure
                for team in teams:
                    if 'team_name' in team and 'products' in team:
                        print(f"   Team: {team['team_name']} with {len(team['products'])} products")
                        
                        # Check product structure
                        for product in team['products']:
                            if 'players' in product and 'totals' in product:
                                player_count = len(product['players'])
                                total_count = product['totals'].get('total_count', 0)
                                print(f"     Product: {product.get('product_title', 'N/A')} - {player_count} players, {total_count} total units")
                                
                                # Validate player data structure
                                for player in product['players']:
                                    required_fields = ['player_name', 'squad_number', 'size']
                                    missing_fields = [f for f in required_fields if f not in player]
                                    if missing_fields:
                                        print(f"     ⚠️  Player missing fields: {missing_fields}")
                    else:
                        print(f"   ⚠️  Team missing required fields: {team}")
            
            # Test with status filter
            success, response = self.run_test(
                "Get Staff Summary with Status Filter", "GET", "/staff/summary?status_filter=PENDING,CONFIRMED", 200, token=admin_token
            )
            
            if success:
                print(f"   Filtered summary returned {len(response)} teams")
            
            # Test with different status filter
            success, response = self.run_test(
                "Get Staff Summary - Pending Only", "GET", "/staff/summary?status_filter=PENDING", 200, token=admin_token
            )
            
            if success:
                print(f"   Pending-only filter returned {len(response)} teams")
        
        # Test with DEVELOPER role
        if 'DEVELOPER' in self.tokens:
            dev_token = self.tokens['DEVELOPER']
            
            success, response = self.run_test(
                "Get Staff Summary (DEVELOPER)", "GET", "/staff/summary", 200, token=dev_token
            )
            
            if success:
                print(f"   DEVELOPER access: {len(response)} teams")
        
        # Test unauthorized access (CLIENT should not access)
        if 'CLIENT' in self.tokens:
            client_token = self.tokens['CLIENT']
            self.run_test(
                "Get Staff Summary (CLIENT - Should Fail)", "GET", "/staff/summary", 403, token=client_token
            )

    def test_rbac(self):
        """Test Role-Based Access Control"""
        print("\n🛡️  Testing RBAC...")
        
        test_cases = [
            # CLIENT should NOT access admin/dev endpoints
            ("CLIENT", "POST", "/products", 403, {"title": "Test"}),
            ("CLIENT", "POST", "/schema/keys", 403, {"key_name": "test"}),
            
            # ADMIN should access products but NOT schema
            ("ADMIN", "GET", "/products", 200, None),
            ("ADMIN", "POST", "/schema/keys", 403, {"key_name": "test"}),
            
            # DEVELOPER should access everything
            ("DEVELOPER", "GET", "/products", 200, None),
            ("DEVELOPER", "GET", "/schema/keys", 200, None),
        ]
        
        for role, method, endpoint, expected_status, data in test_cases:
            if role in self.tokens:
                self.run_test(
                    f"RBAC: {role} {method} {endpoint}", method, endpoint, 
                    expected_status, data, token=self.tokens[role]
                )

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting Kappa Australia B2B Dashboard API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test sequence
        if not self.test_seed_database():
            print("⚠️  Seeding failed, but continuing with existing data...")
        
        if not self.test_authentication():
            print("❌ Authentication failed - cannot continue")
            return False
        
        self.test_auth_me()
        self.test_products_api()
        self.test_orders_api() 
        self.test_pdf_generation()
        self.test_schema_api()
        self.test_stats_api()
        self.test_staff_summary_api()
        self.test_rbac()
        
        # Final results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        if success_rate >= 80:
            print("✅ Backend API testing completed successfully!")
            return True
        else:
            print("❌ Backend API testing failed - too many failures")
            return False

def main():
    tester = KappaAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())