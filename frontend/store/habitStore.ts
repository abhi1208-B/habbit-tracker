import { create } from 'zustand';
import axios from 'axios';
import { format } from 'date-fns';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export interface Habit {
  id: string;
  name: string;
  icon: string;
  category: string;
  is_custom: boolean;
  created_at: string;
}

export interface HabitCompletion {
  id: string;
  habit_id: string;
  date: string;
  completed_at: string;
}

export interface Streak {
  habit_id: string;
  habit_name: string;
  current_streak: number;
  longest_streak: number;
  total_completions: number;
}

export interface Recipe {
  id: string;
  title: string;
  ingredients: string[];
  instructions: string;
  nutrition_info: string;
  category: string;
  is_favorite: boolean;
  created_at: string;
}

interface HabitStore {
  habits: Habit[];
  completions: HabitCompletion[];
  streaks: Streak[];
  recipes: Recipe[];
  loading: boolean;
  error: string | null;
  
  // Habit actions
  fetchHabits: () => Promise<void>;
  createHabit: (name: string, icon: string, category: string) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  
  // Completion actions
  fetchCompletions: (date?: string) => Promise<void>;
  toggleCompletion: (habitId: string, date: string) => Promise<void>;
  fetchCompletionsRange: (startDate: string, endDate: string) => Promise<HabitCompletion[]>;
  
  // Streak actions
  fetchStreaks: () => Promise<void>;
  
  // Recipe actions
  fetchRecipes: () => Promise<void>;
  generateRecipe: (prompt: string, category: string) => Promise<void>;
  toggleRecipeFavorite: (recipeId: string) => Promise<void>;
  deleteRecipe: (recipeId: string) => Promise<void>;
}

export const useHabitStore = create<HabitStore>((set, get) => ({
  habits: [],
  completions: [],
  streaks: [],
  recipes: [],
  loading: false,
  error: null,

  fetchHabits: async () => {
    set({ loading: true, error: null });
    try {
      const response = await axios.get(`${API_URL}/api/habits`);
      set({ habits: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  createHabit: async (name: string, icon: string, category: string) => {
    set({ loading: true, error: null });
    try {
      await axios.post(`${API_URL}/api/habits`, {
        name,
        icon,
        category,
        is_custom: true,
      });
      await get().fetchHabits();
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  deleteHabit: async (habitId: string) => {
    set({ loading: true, error: null });
    try {
      await axios.delete(`${API_URL}/api/habits/${habitId}`);
      await get().fetchHabits();
      await get().fetchStreaks();
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  fetchCompletions: async (date?: string) => {
    try {
      const url = date ? `${API_URL}/api/completions?date=${date}` : `${API_URL}/api/completions`;
      const response = await axios.get(url);
      set({ completions: response.data });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  toggleCompletion: async (habitId: string, date: string) => {
    try {
      await axios.post(`${API_URL}/api/completions`, {
        habit_id: habitId,
        date,
      });
      await get().fetchCompletions();
      await get().fetchStreaks();
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  fetchCompletionsRange: async (startDate: string, endDate: string) => {
    try {
      const response = await axios.get(`${API_URL}/api/completions/range`, {
        params: { start_date: startDate, end_date: endDate },
      });
      return response.data;
    } catch (error: any) {
      set({ error: error.message });
      return [];
    }
  },

  fetchStreaks: async () => {
    try {
      const response = await axios.get(`${API_URL}/api/streaks`);
      set({ streaks: response.data });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  fetchRecipes: async () => {
    set({ loading: true, error: null });
    try {
      const response = await axios.get(`${API_URL}/api/recipes`);
      set({ recipes: response.data, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  generateRecipe: async (prompt: string, category: string) => {
    set({ loading: true, error: null });
    try {
      await axios.post(`${API_URL}/api/recipes/generate`, {
        prompt,
        category,
      });
      await get().fetchRecipes();
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  toggleRecipeFavorite: async (recipeId: string) => {
    try {
      await axios.post(`${API_URL}/api/recipes/favorite`, {
        recipe_id: recipeId,
      });
      await get().fetchRecipes();
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  deleteRecipe: async (recipeId: string) => {
    set({ loading: true, error: null });
    try {
      await axios.delete(`${API_URL}/api/recipes/${recipeId}`);
      await get().fetchRecipes();
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },
}));
