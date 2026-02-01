#!/usr/bin/env python3
"""
Comprehensive Backend API Test Suite for Biohacker Habit Tracker
Tests all endpoints including habits, completions, streaks, and AI recipe generation
"""

import requests
import json
import time
from datetime import datetime, timedelta
from typing import Dict, List, Any

# Base URL from frontend .env
BASE_URL = "https://biohack-habits-21.preview.emergentagent.com/api"

class BiohackerAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.created_habits = []
        self.created_recipes = []
        self.test_results = {
            "habits_management": {"passed": 0, "failed": 0, "details": []},
            "habit_completions": {"passed": 0, "failed": 0, "details": []},
            "streak_calculation": {"passed": 0, "failed": 0, "details": []},
            "ai_recipe_generation": {"passed": 0, "failed": 0, "details": []},
            "recipe_management": {"passed": 0, "failed": 0, "details": []}
        }
    
    def log_result(self, category: str, test_name: str, success: bool, details: str):
        """Log test result"""
        if success:
            self.test_results[category]["passed"] += 1
            status = "✅ PASS"
        else:
            self.test_results[category]["failed"] += 1
            status = "❌ FAIL"
        
        self.test_results[category]["details"].append(f"{status}: {test_name} - {details}")
        print(f"{status}: {test_name} - {details}")
    
    def test_api_health(self):
        """Test if API is accessible"""
        try:
            response = self.session.get(f"{self.base_url}/")
            if response.status_code == 200:
                print("✅ API Health Check: Backend is accessible")
                return True
            else:
                print(f"❌ API Health Check: Backend returned {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ API Health Check: Cannot connect to backend - {str(e)}")
            return False
    
    def test_habits_management(self):
        """Test habit CRUD operations"""
        print("\n🧪 Testing Habits Management...")
        
        # Test 1: Create habits with different categories
        test_habits = [
            {"name": "Morning Workout", "icon": "💪", "category": "workout", "is_custom": True},
            {"name": "Protein Shake", "icon": "🥤", "category": "nutrition", "is_custom": True},
            {"name": "Cold Shower", "icon": "🚿", "category": "recovery", "is_custom": True},
            {"name": "Red Light Therapy", "icon": "🔴", "category": "biohacking", "is_custom": True},
            {"name": "Meditation", "icon": "🧘", "category": "mindfulness", "is_custom": True}
        ]
        
        for habit_data in test_habits:
            try:
                response = self.session.post(f"{self.base_url}/habits", json=habit_data)
                if response.status_code == 200:
                    habit = response.json()
                    self.created_habits.append(habit)
                    self.log_result("habits_management", f"Create {habit_data['category']} habit", True, 
                                  f"Created habit '{habit['name']}' with ID {habit['id']}")
                else:
                    self.log_result("habits_management", f"Create {habit_data['category']} habit", False, 
                                  f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result("habits_management", f"Create {habit_data['category']} habit", False, str(e))
        
        # Test 2: Retrieve all habits
        try:
            response = self.session.get(f"{self.base_url}/habits")
            if response.status_code == 200:
                habits = response.json()
                self.log_result("habits_management", "Get all habits", True, 
                              f"Retrieved {len(habits)} habits")
            else:
                self.log_result("habits_management", "Get all habits", False, 
                              f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("habits_management", "Get all habits", False, str(e))
        
        # Test 3: Delete a habit (will test cascading deletion later)
        if self.created_habits:
            habit_to_delete = self.created_habits[0]
            try:
                response = self.session.delete(f"{self.base_url}/habits/{habit_to_delete['id']}")
                if response.status_code == 200:
                    self.log_result("habits_management", "Delete habit", True, 
                                  f"Deleted habit '{habit_to_delete['name']}'")
                    # Remove from our list
                    self.created_habits.remove(habit_to_delete)
                else:
                    self.log_result("habits_management", "Delete habit", False, 
                                  f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result("habits_management", "Delete habit", False, str(e))
    
    def test_habit_completions(self):
        """Test habit completion tracking"""
        print("\n🧪 Testing Habit Completions...")
        
        if not self.created_habits:
            self.log_result("habit_completions", "Completion tests", False, 
                          "No habits available for testing completions")
            return
        
        habit = self.created_habits[0]
        today = datetime.now().date().isoformat()
        yesterday = (datetime.now().date() - timedelta(days=1)).isoformat()
        
        # Test 1: Toggle completion for today
        try:
            completion_data = {"habit_id": habit["id"], "date": today}
            response = self.session.post(f"{self.base_url}/completions", json=completion_data)
            if response.status_code == 200:
                completion = response.json()
                self.log_result("habit_completions", "Toggle completion (create)", True, 
                              f"Created completion for habit '{habit['name']}' on {today}")
            else:
                self.log_result("habit_completions", "Toggle completion (create)", False, 
                              f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("habit_completions", "Toggle completion (create)", False, str(e))
        
        # Test 2: Toggle again to untoggle (test idempotency)
        try:
            response = self.session.post(f"{self.base_url}/completions", json=completion_data)
            if response.status_code == 200:
                self.log_result("habit_completions", "Toggle completion (remove)", True, 
                              f"Removed completion for habit '{habit['name']}' on {today}")
            else:
                self.log_result("habit_completions", "Toggle completion (remove)", False, 
                              f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("habit_completions", "Toggle completion (remove)", False, str(e))
        
        # Test 3: Create completions for multiple days (for streak testing)
        test_dates = [today, yesterday, (datetime.now().date() - timedelta(days=2)).isoformat()]
        for test_date in test_dates:
            try:
                completion_data = {"habit_id": habit["id"], "date": test_date}
                response = self.session.post(f"{self.base_url}/completions", json=completion_data)
                if response.status_code == 200:
                    self.log_result("habit_completions", f"Create completion for {test_date}", True, 
                                  f"Created completion for {test_date}")
                else:
                    self.log_result("habit_completions", f"Create completion for {test_date}", False, 
                                  f"Status: {response.status_code}")
            except Exception as e:
                self.log_result("habit_completions", f"Create completion for {test_date}", False, str(e))
        
        # Test 4: Get all completions
        try:
            response = self.session.get(f"{self.base_url}/completions")
            if response.status_code == 200:
                completions = response.json()
                self.log_result("habit_completions", "Get all completions", True, 
                              f"Retrieved {len(completions)} completions")
            else:
                self.log_result("habit_completions", "Get all completions", False, 
                              f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("habit_completions", "Get all completions", False, str(e))
        
        # Test 5: Get completions for specific date
        try:
            response = self.session.get(f"{self.base_url}/completions?date={today}")
            if response.status_code == 200:
                completions = response.json()
                self.log_result("habit_completions", "Get completions by date", True, 
                              f"Retrieved {len(completions)} completions for {today}")
            else:
                self.log_result("habit_completions", "Get completions by date", False, 
                              f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("habit_completions", "Get completions by date", False, str(e))
        
        # Test 6: Get completions range
        start_date = (datetime.now().date() - timedelta(days=7)).isoformat()
        end_date = today
        try:
            response = self.session.get(f"{self.base_url}/completions/range?start_date={start_date}&end_date={end_date}")
            if response.status_code == 200:
                completions = response.json()
                self.log_result("habit_completions", "Get completions range", True, 
                              f"Retrieved {len(completions)} completions for range {start_date} to {end_date}")
            else:
                self.log_result("habit_completions", "Get completions range", False, 
                              f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("habit_completions", "Get completions range", False, str(e))
    
    def test_streak_calculation(self):
        """Test streak calculation functionality"""
        print("\n🧪 Testing Streak Calculation...")
        
        try:
            response = self.session.get(f"{self.base_url}/streaks")
            if response.status_code == 200:
                streaks = response.json()
                self.log_result("streak_calculation", "Get all streaks", True, 
                              f"Retrieved streaks for {len(streaks)} habits")
                
                # Verify streak data structure
                for streak in streaks:
                    required_fields = ["habit_id", "habit_name", "current_streak", "longest_streak", "total_completions"]
                    if all(field in streak for field in required_fields):
                        self.log_result("streak_calculation", f"Streak data for {streak['habit_name']}", True, 
                                      f"Current: {streak['current_streak']}, Longest: {streak['longest_streak']}, Total: {streak['total_completions']}")
                    else:
                        self.log_result("streak_calculation", f"Streak data for {streak.get('habit_name', 'unknown')}", False, 
                                      f"Missing required fields in streak data")
            else:
                self.log_result("streak_calculation", "Get all streaks", False, 
                              f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("streak_calculation", "Get all streaks", False, str(e))
    
    def test_ai_recipe_generation(self):
        """Test AI recipe generation with Emergent LLM"""
        print("\n🧪 Testing AI Recipe Generation...")
        
        # Test recipe generation
        recipe_requests = [
            {"prompt": "high protein breakfast for powerlifters", "category": "high-protein"},
            {"prompt": "pre-workout energy boost meal", "category": "pre-workout"},
            {"prompt": "post-workout recovery smoothie", "category": "post-workout"}
        ]
        
        for recipe_request in recipe_requests:
            try:
                response = self.session.post(f"{self.base_url}/recipes/generate", json=recipe_request)
                if response.status_code == 200:
                    recipe = response.json()
                    self.created_recipes.append(recipe)
                    
                    # Verify recipe structure
                    required_fields = ["id", "title", "ingredients", "instructions", "nutrition_info", "category"]
                    if all(field in recipe for field in required_fields):
                        self.log_result("ai_recipe_generation", f"Generate {recipe_request['category']} recipe", True, 
                                      f"Generated recipe '{recipe['title']}' with {len(recipe['ingredients'])} ingredients")
                    else:
                        self.log_result("ai_recipe_generation", f"Generate {recipe_request['category']} recipe", False, 
                                      f"Recipe missing required fields: {recipe}")
                else:
                    self.log_result("ai_recipe_generation", f"Generate {recipe_request['category']} recipe", False, 
                                  f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result("ai_recipe_generation", f"Generate {recipe_request['category']} recipe", False, str(e))
    
    def test_recipe_management(self):
        """Test recipe CRUD operations"""
        print("\n🧪 Testing Recipe Management...")
        
        # Test 1: Get all recipes
        try:
            response = self.session.get(f"{self.base_url}/recipes")
            if response.status_code == 200:
                recipes = response.json()
                self.log_result("recipe_management", "Get all recipes", True, 
                              f"Retrieved {len(recipes)} recipes")
            else:
                self.log_result("recipe_management", "Get all recipes", False, 
                              f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("recipe_management", "Get all recipes", False, str(e))
        
        # Test 2: Toggle favorite (if we have recipes)
        if self.created_recipes:
            recipe = self.created_recipes[0]
            try:
                favorite_data = {"recipe_id": recipe["id"]}
                response = self.session.post(f"{self.base_url}/recipes/favorite", json=favorite_data)
                if response.status_code == 200:
                    result = response.json()
                    self.log_result("recipe_management", "Toggle recipe favorite", True, 
                                  f"Toggled favorite status to {result.get('is_favorite')}")
                else:
                    self.log_result("recipe_management", "Toggle recipe favorite", False, 
                                  f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result("recipe_management", "Toggle recipe favorite", False, str(e))
        
        # Test 3: Delete recipe
        if self.created_recipes:
            recipe = self.created_recipes[0]
            try:
                response = self.session.delete(f"{self.base_url}/recipes/{recipe['id']}")
                if response.status_code == 200:
                    self.log_result("recipe_management", "Delete recipe", True, 
                                  f"Deleted recipe '{recipe['title']}'")
                    self.created_recipes.remove(recipe)
                else:
                    self.log_result("recipe_management", "Delete recipe", False, 
                                  f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result("recipe_management", "Delete recipe", False, str(e))
    
    def test_cascading_deletion(self):
        """Test that deleting a habit also deletes its completions"""
        print("\n🧪 Testing Cascading Deletion...")
        
        if not self.created_habits:
            print("No habits available for cascading deletion test")
            return
        
        habit = self.created_habits[0]
        
        # Create a completion for this habit
        try:
            completion_data = {"habit_id": habit["id"], "date": datetime.now().date().isoformat()}
            response = self.session.post(f"{self.base_url}/completions", json=completion_data)
            if response.status_code == 200:
                print(f"✅ Created completion for habit {habit['name']}")
            else:
                print(f"❌ Failed to create completion for cascading test")
                return
        except Exception as e:
            print(f"❌ Error creating completion for cascading test: {e}")
            return
        
        # Delete the habit
        try:
            response = self.session.delete(f"{self.base_url}/habits/{habit['id']}")
            if response.status_code == 200:
                print(f"✅ Deleted habit {habit['name']}")
                
                # Check if completions were also deleted
                response = self.session.get(f"{self.base_url}/completions")
                if response.status_code == 200:
                    completions = response.json()
                    remaining_completions = [c for c in completions if c["habit_id"] == habit["id"]]
                    if len(remaining_completions) == 0:
                        print("✅ Cascading deletion: Completions were properly deleted")
                    else:
                        print(f"❌ Cascading deletion: {len(remaining_completions)} completions still exist")
                
                self.created_habits.remove(habit)
            else:
                print(f"❌ Failed to delete habit for cascading test")
        except Exception as e:
            print(f"❌ Error in cascading deletion test: {e}")
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "="*80)
        print("🧪 BACKEND API TEST SUMMARY")
        print("="*80)
        
        total_passed = 0
        total_failed = 0
        
        for category, results in self.test_results.items():
            passed = results["passed"]
            failed = results["failed"]
            total_passed += passed
            total_failed += failed
            
            status = "✅" if failed == 0 else "❌"
            print(f"\n{status} {category.replace('_', ' ').title()}: {passed} passed, {failed} failed")
            
            if results["details"]:
                for detail in results["details"]:
                    print(f"  {detail}")
        
        print(f"\n{'='*80}")
        print(f"OVERALL RESULT: {total_passed} passed, {total_failed} failed")
        
        if total_failed == 0:
            print("🎉 ALL TESTS PASSED!")
        else:
            print(f"⚠️  {total_failed} TESTS FAILED - See details above")
        
        return total_failed == 0

def main():
    """Run all backend API tests"""
    print("🚀 Starting Biohacker Habit Tracker Backend API Tests")
    print(f"🔗 Testing against: {BASE_URL}")
    
    tester = BiohackerAPITester()
    
    # Check API health first
    if not tester.test_api_health():
        print("❌ Cannot proceed - Backend API is not accessible")
        return False
    
    # Run all test suites
    tester.test_habits_management()
    tester.test_habit_completions()
    tester.test_streak_calculation()
    tester.test_ai_recipe_generation()
    tester.test_recipe_management()
    tester.test_cascading_deletion()
    
    # Print summary
    success = tester.print_summary()
    return success

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)