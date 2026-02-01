import React, { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useHabitStore } from '../../store/habitStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

export default function ProfileScreen() {
  const { colors, theme, toggleTheme } = useTheme();
  const { streaks, habits, fetchHabits, fetchStreaks } = useHabitStore();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([fetchHabits(), fetchStreaks()]);
  };

  const handleToggleTheme = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleTheme();
  };

  const totalCompletions = streaks.reduce((sum, s) => sum + s.total_completions, 0);
  const maxStreak = Math.max(...streaks.map((s) => s.longest_streak), 0);
  const activeHabits = habits.length;
  const averageCompletion = activeHabits > 0 ? Math.round(totalCompletions / activeHabits) : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Your biohacker stats</Text>
          </View>
        </View>

        {/* Stats Overview */}
        <View style={[styles.statsCard, { backgroundColor: colors.cardBg }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Overview</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="flame" size={28} color={colors.primary} />
              </View>
              <Text style={[styles.statValue, { color: colors.text }]}>{maxStreak}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Longest Streak</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: colors.success + '20' }]}>
                <Ionicons name="checkmark-circle" size={28} color={colors.success} />
              </View>
              <Text style={[styles.statValue, { color: colors.text }]}>{totalCompletions}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Completed</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: colors.accent + '20' }]}>
                <Ionicons name="trophy" size={28} color={colors.accent} />
              </View>
              <Text style={[styles.statValue, { color: colors.text }]}>{activeHabits}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Active Habits</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: colors.secondary + '20' }]}>
                <Ionicons name="stats-chart" size={28} color={colors.secondary} />
              </View>
              <Text style={[styles.statValue, { color: colors.text }]}>{averageCompletion}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg per Habit</Text>
            </View>
          </View>
        </View>

        {/* Top Performing Habits */}
        <View style={[styles.section, { backgroundColor: colors.cardBg }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Top Performing Habits</Text>
          {streaks
            .slice()
            .sort((a, b) => b.current_streak - a.current_streak)
            .slice(0, 5)
            .map((streak) => (
              <View key={streak.habit_id} style={[styles.habitRow, { borderBottomColor: colors.border }]}>
                <View style={styles.habitRowLeft}>
                  <Ionicons name="flame" size={20} color={colors.accent} />
                  <Text style={[styles.habitRowName, { color: colors.text }]}>{streak.habit_name}</Text>
                </View>
                <View style={styles.habitRowRight}>
                  <Text style={[styles.habitRowStreak, { color: colors.primary }]}>
                    {streak.current_streak} days
                  </Text>
                </View>
              </View>
            ))}
          {streaks.length === 0 && (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No habits yet. Start tracking to see your top performers!
            </Text>
          )}
        </View>

        {/* Settings */}
        <View style={[styles.section, { backgroundColor: colors.cardBg }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Settings</Text>
          
          <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
            <View style={styles.settingLeft}>
              <Ionicons
                name={theme === 'dark' ? 'moon' : 'sunny'}
                size={24}
                color={colors.primary}
              />
              <View style={styles.settingText}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>Dark Mode</Text>
                <Text style={[styles.settingSubtitle, { color: colors.textSecondary }]}>
                  Toggle light/dark theme
                </Text>
              </View>
            </View>
            <Switch
              value={theme === 'dark'}
              onValueChange={handleToggleTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="white"
            />
          </View>
        </View>

        {/* About */}
        <View style={[styles.section, { backgroundColor: colors.cardBg }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>About</Text>
          <Text style={[styles.aboutText, { color: colors.textSecondary }]}>
            Biohacker Habit Tracker v1.0{'\n\n'}
            Track your daily habits, maintain streaks, and optimize your performance with AI-powered nutrition recipes.
            {'\n\n'}
            Built for powerlifters, athletes, and biohackers who take their health seriously.
          </Text>
        </View>

        {/* Achievements Badge */}
        <View style={[styles.achievementBanner, { backgroundColor: colors.primary }]}>
          <Ionicons name="trophy" size={32} color="white" />
          <View style={styles.achievementText}>
            <Text style={styles.achievementTitle}>Keep Going!</Text>
            <Text style={styles.achievementSubtitle}>
              You're building incredible consistency
            </Text>
          </View>
        </View>
      </ScrollView>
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
  statsCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statItem: {
    alignItems: 'center',
    width: '47%',
  },
  statIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  habitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  habitRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  habitRowName: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  habitRowRight: {
    alignItems: 'flex-end',
  },
  habitRowStreak: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 20,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 13,
  },
  aboutText: {
    fontSize: 14,
    lineHeight: 20,
  },
  achievementBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    gap: 16,
    marginBottom: 16,
  },
  achievementText: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  achievementSubtitle: {
    fontSize: 14,
    color: 'white',
    opacity: 0.9,
  },
});
