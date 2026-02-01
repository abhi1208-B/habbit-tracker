from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, date
from bson import ObjectId
from emergentintegrations.llm.chat import LlmChat, UserMessage
import uuid

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Models
class Habit(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    icon: str
    category: str  # workout, nutrition, recovery, mindfulness, biohacking
    is_custom: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

class HabitCreate(BaseModel):
    name: str
    icon: str
    category: str
    is_custom: bool = False

class HabitCompletion(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    habit_id: str
    date: str  # YYYY-MM-DD format
    completed_at: datetime = Field(default_factory=datetime.utcnow)

class HabitCompletionCreate(BaseModel):
    habit_id: str
    date: str

class Recipe(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    ingredients: List[str]
    instructions: str
    nutrition_info: str
    category: str  # pre-workout, post-workout, high-protein, etc.
    is_favorite: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

class RecipeCreate(BaseModel):
    prompt: str
    category: str

class RecipeToggleFavorite(BaseModel):
    recipe_id: str

class StreakResponse(BaseModel):
    habit_id: str
    habit_name: str
    current_streak: int
    longest_streak: int
    total_completions: int

# Routes
@api_router.get("/")
async def root():
    return {"message": "Biohacker Habit Tracker API"}

# Habit Routes
@api_router.post("/habits", response_model=Habit)
async def create_habit(habit: HabitCreate):
    habit_obj = Habit(**habit.dict())
    await db.habits.insert_one(habit_obj.dict())
    return habit_obj

@api_router.get("/habits", response_model=List[Habit])
async def get_habits():
    habits = await db.habits.find().to_list(1000)
    return [Habit(**habit) for habit in habits]

@api_router.delete("/habits/{habit_id}")
async def delete_habit(habit_id: str):
    result = await db.habits.delete_one({"id": habit_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Habit not found")
    # Also delete all completions for this habit
    await db.habit_completions.delete_many({"habit_id": habit_id})
    return {"message": "Habit deleted successfully"}

# Habit Completion Routes
@api_router.post("/completions", response_model=HabitCompletion)
async def toggle_habit_completion(completion: HabitCompletionCreate):
    # Check if already completed
    existing = await db.habit_completions.find_one({
        "habit_id": completion.habit_id,
        "date": completion.date
    })
    
    if existing:
        # Remove completion (untoggle)
        await db.habit_completions.delete_one({"_id": existing["_id"]})
        return HabitCompletion(**existing)
    else:
        # Add completion
        completion_obj = HabitCompletion(**completion.dict())
        await db.habit_completions.insert_one(completion_obj.dict())
        return completion_obj

@api_router.get("/completions", response_model=List[HabitCompletion])
async def get_completions(date: Optional[str] = None):
    query = {}
    if date:
        query["date"] = date
    completions = await db.habit_completions.find(query).to_list(10000)
    return [HabitCompletion(**completion) for completion in completions]

@api_router.get("/completions/range")
async def get_completions_range(start_date: str, end_date: str):
    completions = await db.habit_completions.find({
        "date": {"$gte": start_date, "$lte": end_date}
    }).to_list(10000)
    return [HabitCompletion(**completion) for completion in completions]

# Streak Calculation
@api_router.get("/streaks", response_model=List[StreakResponse])
async def get_all_streaks():
    habits = await db.habits.find().to_list(1000)
    streaks = []
    
    for habit in habits:
        habit_obj = Habit(**habit)
        completions = await db.habit_completions.find(
            {"habit_id": habit_obj.id}
        ).sort("date", -1).to_list(10000)
        
        if not completions:
            streaks.append(StreakResponse(
                habit_id=habit_obj.id,
                habit_name=habit_obj.name,
                current_streak=0,
                longest_streak=0,
                total_completions=0
            ))
            continue
        
        # Calculate streaks
        dates = sorted([c["date"] for c in completions], reverse=True)
        current_streak = 0
        longest_streak = 0
        temp_streak = 1
        
        # Current streak
        today = datetime.now().date().isoformat()
        if dates and dates[0] == today:
            current_streak = 1
            for i in range(len(dates) - 1):
                date1 = datetime.fromisoformat(dates[i]).date()
                date2 = datetime.fromisoformat(dates[i + 1]).date()
                diff = (date1 - date2).days
                if diff == 1:
                    current_streak += 1
                else:
                    break
        
        # Longest streak
        for i in range(len(dates) - 1):
            date1 = datetime.fromisoformat(dates[i]).date()
            date2 = datetime.fromisoformat(dates[i + 1]).date()
            diff = (date1 - date2).days
            if diff == 1:
                temp_streak += 1
                longest_streak = max(longest_streak, temp_streak)
            else:
                temp_streak = 1
        longest_streak = max(longest_streak, temp_streak, current_streak)
        
        streaks.append(StreakResponse(
            habit_id=habit_obj.id,
            habit_name=habit_obj.name,
            current_streak=current_streak,
            longest_streak=longest_streak,
            total_completions=len(completions)
        ))
    
    return streaks

# Recipe Generation with AI
@api_router.post("/recipes/generate")
async def generate_recipe(recipe_request: RecipeCreate):
    try:
        # Initialize LLM chat
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=str(uuid.uuid4()),
            system_message="You are a nutrition expert specializing in recipes for powerlifters, athletes, and biohackers. Generate healthy, high-protein recipes with clear ingredients and instructions."
        ).with_model("openai", "gpt-5.2")
        
        # Create prompt
        prompt = f"Generate a {recipe_request.category} recipe. {recipe_request.prompt}. Format the response as JSON with fields: title, ingredients (array), instructions (string), nutrition_info (string with calories, protein, carbs, fats)."
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse response and save recipe
        import json
        try:
            # Try to extract JSON from response
            response_text = response.strip()
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0].strip()
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0].strip()
            
            recipe_data = json.loads(response_text)
            
            recipe_obj = Recipe(
                title=recipe_data.get("title", "Generated Recipe"),
                ingredients=recipe_data.get("ingredients", []),
                instructions=recipe_data.get("instructions", ""),
                nutrition_info=recipe_data.get("nutrition_info", ""),
                category=recipe_request.category
            )
        except:
            # Fallback if JSON parsing fails
            recipe_obj = Recipe(
                title=f"{recipe_request.category} Recipe",
                ingredients=["See instructions"],
                instructions=response,
                nutrition_info="Nutrition info not available",
                category=recipe_request.category
            )
        
        await db.recipes.insert_one(recipe_obj.dict())
        return recipe_obj
        
    except Exception as e:
        logger.error(f"Error generating recipe: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating recipe: {str(e)}")

@api_router.get("/recipes", response_model=List[Recipe])
async def get_recipes():
    recipes = await db.recipes.find().sort("created_at", -1).to_list(1000)
    return [Recipe(**recipe) for recipe in recipes]

@api_router.post("/recipes/favorite")
async def toggle_favorite(data: RecipeToggleFavorite):
    recipe = await db.recipes.find_one({"id": data.recipe_id})
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    
    new_favorite_status = not recipe.get("is_favorite", False)
    await db.recipes.update_one(
        {"id": data.recipe_id},
        {"$set": {"is_favorite": new_favorite_status}}
    )
    return {"is_favorite": new_favorite_status}

@api_router.delete("/recipes/{recipe_id}")
async def delete_recipe(recipe_id: str):
    result = await db.recipes.delete_one({"id": recipe_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Recipe not found")
    return {"message": "Recipe deleted successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
