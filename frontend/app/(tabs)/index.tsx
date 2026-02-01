import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useHabitStore, Habit } from '../../store/habitStore';
import { format } from 'date-fns';
import { DEFAULT_HABITS } from '../../constants/habits';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function TodayScreen() {
  const { colors } = useTheme();
  const {
    habits,
    completions,
    streaks,
    loading,
    fetchHabits,
    fetchCompletions,
    fetchStreaks,
    toggleCompletion,
    createHabit,
    deleteHabit,
  } = useHabitStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDefaultHabits, setShowDefaultHabits] = useState(false);
  const [customHabitName, setCustomHabitName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('checkmark-circle');
  const [selectedCategory, setSelectedCategory] = useState('workout');

  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([fetchHabits(), fetchCompletions(), fetchStreaks()]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleToggleHabit = async (habitId: string) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await toggleCompletion(habitId, today);
  };

  const isHabitCompleted = (habitId: string) => {
    return completions.some(
      (c) => c.habit_id === habitId && c.date === today
    );
  };

  const getHabitStreak = (habitId: string) => {
    return streaks.find((s) => s.habit_id === habitId);
  };

  const handleAddCustomHabit = async () => {
    if (!customHabitName.trim()) {
      Alert.alert('Error', 'Please enter a habit name');
      return;
    }
    await createHabit(customHabitName, selectedIcon, selectedCategory);
    setCustomHabitName('');
    setShowAddModal(false);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleAddDefaultHabit = async (habit: any) => {
    await createHabit(habit.name, habit.icon, habit.category);
    setShowDefaultHabits(false);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDeleteHabit = (habitId: string, habitName: string) => {
    Alert.alert(
      'Delete Habit',
      `Are you sure you want to delete "${habitName}"? This will also delete all completion history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteHabit(habitId);
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  const completedToday = habits.filter((h) => isHabitCompleted(h.id)).length;
  const totalHabits = habits.length;
  const progressPercentage = totalHabits > 0 ? (completedToday / totalHabits) * 100 : 0;

  const categories = [
    { value: 'workout', label: 'Workout', icon: 'barbell' },
    { value: 'nutrition', label: 'Nutrition', icon: 'nutrition' },
    { value: 'recovery', label: 'Recovery', icon: 'bed' },
    { value: 'biohacking', label: 'Biohacking', icon: 'flash' },
    { value: 'mindfulness', label: 'Mindfulness', icon: 'leaf' },
  ];

  const icons = [
    'checkmark-circle',
    'barbell',
    'fitness',
    'bicycle',
    'body',
    'nutrition',
    'water',
    'restaurant',
    'medical',
    'snow',
    'moon',
    'flame',
    'sunny',
    'leaf',
    'wind',
    'journal',
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Today</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {format(new Date(), 'EEEE, MMMM d')}
            </Text>
          </View>
        </View>

        {/* Progress Card */}
        <View style={[styles.progressCard, { backgroundColor: colors.cardBg }]}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressTitle, { color: colors.text }]}>Daily Progress</Text>
            <Text style={[styles.progressCount, { color: colors.primary }]}>
              {completedToday}/{totalHabits}
            </Text>
          </View>
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.progressFill,
                { backgroundColor: colors.primary, width: `${progressPercentage}%` },
              ]}
            />
          </View>
          <Text style={[styles.progressText, { color: colors.textSecondary }]}>
            {Math.round(progressPercentage)}% Complete
          </Text>
        </View>

        {/* Habits List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Habits</Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              onPress={() => setShowAddModal(true)}
            >
              <Ionicons name="add" size={20} color="white" />
            </TouchableOpacity>
          </View>

          {habits.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="clipboard-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No habits yet. Add your first habit!
              </Text>
            </View>
          )}

          {habits.map((habit) => {
            const completed = isHabitCompleted(habit.id);
            const streak = getHabitStreak(habit.id);

            return (
              <TouchableOpacity
                key={habit.id}
                style={[
                  styles.habitCard,
                  { backgroundColor: colors.cardBg, borderColor: colors.border },
                  completed && { borderColor: colors.primary, borderWidth: 2 },
                ]}
                onPress={() => handleToggleHabit(habit.id)}
                onLongPress={() => handleDeleteHabit(habit.id, habit.name)}
                activeOpacity={0.7}
              >
                <View style={styles.habitLeft}>
                  <View
                    style={[
                      styles.checkbox,
                      { borderColor: colors.border },
                      completed && { backgroundColor: colors.primary, borderColor: colors.primary },
                    ]}
                  >
                    {completed && <Ionicons name="checkmark" size={24} color="white" />}
                  </View>
                  <View style={styles.habitInfo}>
                    <View style={styles.habitNameRow}>
                      <Ionicons
                        name={habit.icon as any}
                        size={20}
                        color={completed ? colors.primary : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.habitName,
                          { color: colors.text },
                          completed && { color: colors.primary },
                        ]}
                      >
                        {habit.name}
                      </Text>
                    </View>
                    {streak && streak.current_streak > 0 && (
                      <View style={styles.streakBadge}>
                        <Ionicons name="flame" size={14} color={colors.accent} />
                        <Text style={[styles.streakText, { color: colors.accent }]}>
                          {streak.current_streak} day streak
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Add Habit Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add New Habit</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.defaultHabitsButton, { backgroundColor: colors.primary }]}
              onPress={() => setShowDefaultHabits(true)}
            >
              <Text style={styles.defaultHabitsButtonText}>Choose from Default Habits</Text>
            </TouchableOpacity>

            <Text style={[styles.orText, { color: colors.textSecondary }]}>or create custom</Text>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              placeholder="Habit name (e.g., Morning Run)"
              placeholderTextColor={colors.textSecondary}
              value={customHabitName}
              onChangeText={setCustomHabitName}
            />

            <Text style={[styles.label, { color: colors.text }]}>Category</Text>
            <View style={styles.categoryGrid}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.categoryChip,
                    { backgroundColor: colors.background, borderColor: colors.border },
                    selectedCategory === cat.value && { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
                  onPress={() => setSelectedCategory(cat.value)}
                >
                  <Ionicons
                    name={cat.icon as any}
                    size={20}
                    color={selectedCategory === cat.value ? 'white' : colors.text}
                  />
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
            </View>

            <Text style={[styles.label, { color: colors.text }]}>Icon</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconScroll}>
              {icons.map((icon) => (
                <TouchableOpacity
                  key={icon}
                  style={[
                    styles.iconOption,
                    { backgroundColor: colors.background, borderColor: colors.border },
                    selectedIcon === icon && { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
                  onPress={() => setSelectedIcon(icon)}
                >
                  <Ionicons name={icon as any} size={24} color={selectedIcon === icon ? 'white' : colors.text} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.createButton, { backgroundColor: colors.primary }]}
              onPress={handleAddCustomHabit}
            >
              <Text style={styles.createButtonText}>Create Habit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Default Habits Modal */}
      <Modal
        visible={showDefaultHabits}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDefaultHabits(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Default Habits</Text>
              <TouchableOpacity onPress={() => setShowDefaultHabits(false)}>
                <Ionicons name="close" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.defaultHabitsList}>
              {DEFAULT_HABITS.map((habit, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.defaultHabitItem, { backgroundColor: colors.background, borderColor: colors.border }]}
                  onPress={() => handleAddDefaultHabit(habit)}
                >
                  <Ionicons name={habit.icon as any} size={24} color={colors.primary} />
                  <Text style={[styles.defaultHabitText, { color: colors.text }]}>{habit.name}</Text>
                  <Ionicons name="add-circle" size={24} color={colors.primary} />
                </TouchableOpacity>
              ))}
            </ScrollView>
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
  scrollContent: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 4,
  },
  progressCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  progressCount: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  progressBar: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  progressText: {
    fontSize: 14,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  habitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  habitLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  habitInfo: {
    flex: 1,
  },
  habitNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  habitName: {
    fontSize: 16,
    fontWeight: '600',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '600',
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
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  defaultHabitsButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  defaultHabitsButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  orText: {
    textAlign: 'center',
    marginBottom: 16,
    fontSize: 14,
  },
  input: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  iconScroll: {
    marginBottom: 24,
  },
  iconOption: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
  },
  createButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  defaultHabitsList: {
    maxHeight: 400,
  },
  defaultHabitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    gap: 12,
  },
  defaultHabitText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
});
