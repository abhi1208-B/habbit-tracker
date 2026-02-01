import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useHabitStore, Recipe } from '../../store/habitStore';
import { RECIPE_CATEGORIES } from '../../constants/habits';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';

export default function RecipesScreen() {
  const { colors } = useTheme();
  const { recipes, loading, fetchRecipes, generateRecipe, toggleRecipeFavorite, deleteRecipe } =
    useHabitStore();

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [prompt, setPrompt] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('high-protein');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchRecipes();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRecipes();
    setRefreshing(false);
  };

  const handleGenerateRecipe = async () => {
    if (!prompt.trim()) {
      Alert.alert('Error', 'Please enter what kind of recipe you want');
      return;
    }
    await generateRecipe(prompt, selectedCategory);
    setPrompt('');
    setShowGenerateModal(false);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleToggleFavorite = async (recipeId: string) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleRecipeFavorite(recipeId);
  };

  const handleDeleteRecipe = (recipeId: string, recipeTitle: string) => {
    Alert.alert('Delete Recipe', `Are you sure you want to delete "${recipeTitle}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteRecipe(recipeId);
          if (selectedRecipe?.id === recipeId) {
            setSelectedRecipe(null);
          }
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const handleShareRecipe = async (recipe: Recipe) => {
    const shareContent = `🍽️ ${recipe.title}\n\n📋 Ingredients:\n${recipe.ingredients.join('\n')}\n\n👨‍🍳 Instructions:\n${recipe.instructions}\n\n💪 Nutrition:\n${recipe.nutrition_info}\n\n#BiohackerFuel #HealthyEating`;

    try {
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync('data:text/plain;base64,' + btoa(shareContent));
      } else {
        Alert.alert('Share', shareContent);
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Recipes</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>AI-powered nutrition</Text>
        </View>
        <TouchableOpacity
          style={[styles.generateButton, { backgroundColor: colors.primary }]}
          onPress={() => setShowGenerateModal(true)}
        >
          <Ionicons name="sparkles" size={20} color="white" />
          <Text style={styles.generateButtonText}>Generate</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {loading && recipes.length === 0 && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Generating recipe...</Text>
          </View>
        )}

        {!loading && recipes.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="restaurant-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No recipes yet. Generate your first recipe!
            </Text>
          </View>
        )}

        <View style={styles.recipeGrid}>
          {recipes.map((recipe) => (
            <TouchableOpacity
              key={recipe.id}
              style={[styles.recipeCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
              onPress={() => setSelectedRecipe(recipe)}
              activeOpacity={0.7}
            >
              <View style={styles.recipeHeader}>
                <View style={[styles.categoryBadge, { backgroundColor: colors.primary + '20' }]}>
                  <Text style={[styles.categoryText, { color: colors.primary }]}>{recipe.category}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleToggleFavorite(recipe.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name={recipe.is_favorite ? 'heart' : 'heart-outline'}
                    size={24}
                    color={recipe.is_favorite ? colors.error : colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
              <Text style={[styles.recipeTitle, { color: colors.text }]}>{recipe.title}</Text>
              <Text style={[styles.recipePreview, { color: colors.textSecondary }]} numberOfLines={2}>
                {recipe.ingredients.slice(0, 3).join(', ')}...
              </Text>
              <View style={styles.recipeFooter}>
                <Ionicons name="nutrition" size={16} color={colors.textSecondary} />
                <Text style={[styles.nutritionText, { color: colors.textSecondary }]} numberOfLines={1}>
                  {recipe.nutrition_info}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Generate Recipe Modal */}
      <Modal
        visible={showGenerateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowGenerateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Generate Recipe</Text>
              <TouchableOpacity onPress={() => setShowGenerateModal(false)}>
                <Ionicons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.text }]}>What do you want?</Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
              ]}
              placeholder="e.g., high protein breakfast with eggs"
              placeholderTextColor={colors.textSecondary}
              value={prompt}
              onChangeText={setPrompt}
              multiline
              numberOfLines={3}
            />

            <Text style={[styles.label, { color: colors.text }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {RECIPE_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.categoryChip,
                    { backgroundColor: colors.background, borderColor: colors.border },
                    selectedCategory === cat.value && {
                      backgroundColor: colors.primary,
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={() => setSelectedCategory(cat.value)}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      { color: colors.text },
                      selectedCategory === cat.value && { color: 'white' },
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.generateModalButton, { backgroundColor: colors.primary }]}
              onPress={handleGenerateRecipe}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={20} color="white" />
                  <Text style={styles.generateModalButtonText}>Generate Recipe</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Recipe Detail Modal */}
      <Modal
        visible={selectedRecipe !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedRecipe(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            {selectedRecipe && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={2}>
                    {selectedRecipe.title}
                  </Text>
                  <TouchableOpacity onPress={() => setSelectedRecipe(null)}>
                    <Ionicons name="close" size={28} color={colors.text} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.recipeDetail}>
                  <View style={[styles.categoryBadge, { backgroundColor: colors.primary + '20', alignSelf: 'flex-start' }]}>
                    <Text style={[styles.categoryText, { color: colors.primary }]}>{selectedRecipe.category}</Text>
                  </View>

                  <Text style={[styles.sectionTitle, { color: colors.text }]}>📋 Ingredients</Text>
                  {selectedRecipe.ingredients.map((ingredient, index) => (
                    <Text key={index} style={[styles.ingredientText, { color: colors.text }]}>
                      • {ingredient}
                    </Text>
                  ))}

                  <Text style={[styles.sectionTitle, { color: colors.text }]}>👨‍🍳 Instructions</Text>
                  <Text style={[styles.instructionText, { color: colors.text }]}>{selectedRecipe.instructions}</Text>

                  <Text style={[styles.sectionTitle, { color: colors.text }]}>💪 Nutrition Info</Text>
                  <Text style={[styles.nutritionInfo, { color: colors.text }]}>{selectedRecipe.nutrition_info}</Text>
                </ScrollView>

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.primary }]}
                    onPress={() => selectedRecipe && handleShareRecipe(selectedRecipe)}
                  >
                    <Ionicons name="share-social" size={20} color="white" />
                    <Text style={styles.actionButtonText}>Share</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.error }]}
                    onPress={() => selectedRecipe && handleDeleteRecipe(selectedRecipe.id, selectedRecipe.title)}
                  >
                    <Ionicons name="trash" size={20} color="white" />
                    <Text style={styles.actionButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 4,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 6,
  },
  generateButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    paddingTop: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  recipeGrid: {
    gap: 16,
  },
  recipeCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  recipeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  recipeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  recipePreview: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  recipeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nutritionText: {
    fontSize: 12,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  input: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  categoryScroll: {
    marginBottom: 24,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  generateModalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  generateModalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  recipeDetail: {
    flex: 1,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 12,
  },
  ingredientText: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 16,
    lineHeight: 24,
  },
  nutritionInfo: {
    fontSize: 16,
    lineHeight: 24,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});
