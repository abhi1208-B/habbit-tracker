import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useHabitStore } from '../../store/habitStore';
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CalendarScreen() {
  const { colors, theme } = useTheme();
  const { habits, fetchHabits, fetchCompletionsRange } = useHabitStore();
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [markedDates, setMarkedDates] = useState<any>({});
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    fetchHabits();
    loadMonthData(new Date());
  }, []);

  const loadMonthData = async (date: Date) => {
    const start = format(startOfMonth(date), 'yyyy-MM-dd');
    const end = format(endOfMonth(date), 'yyyy-MM-dd');
    
    const completions = await fetchCompletionsRange(start, end);
    
    // Create marked dates object
    const marked: any = {};
    
    // Group completions by date
    const completionsByDate: { [key: string]: number } = {};
    completions.forEach((completion) => {
      if (!completionsByDate[completion.date]) {
        completionsByDate[completion.date] = 0;
      }
      completionsByDate[completion.date]++;
    });
    
    // Mark dates with completions
    Object.keys(completionsByDate).forEach((date) => {
      const count = completionsByDate[date];
      const totalHabits = habits.length;
      const percentage = totalHabits > 0 ? (count / totalHabits) * 100 : 0;
      
      let dotColor = colors.error;
      if (percentage >= 80) dotColor = colors.success;
      else if (percentage >= 50) dotColor = colors.warning;
      
      marked[date] = {
        marked: true,
        dotColor,
        customStyles: {
          container: {
            backgroundColor: percentage >= 80 ? colors.success + '20' : 'transparent',
          },
        },
      };
    });
    
    // Mark selected date
    marked[selectedDate] = {
      ...marked[selectedDate],
      selected: true,
      selectedColor: colors.primary,
    };
    
    setMarkedDates(marked);
  };

  const onMonthChange = (month: DateData) => {
    const newDate = new Date(month.year, month.month - 1, 1);
    setCurrentMonth(newDate);
    loadMonthData(newDate);
  };

  const onDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
    const newMarked = { ...markedDates };
    
    // Remove previous selection
    Object.keys(newMarked).forEach((key) => {
      if (newMarked[key].selected) {
        delete newMarked[key].selected;
        delete newMarked[key].selectedColor;
      }
    });
    
    // Add new selection
    newMarked[day.dateString] = {
      ...newMarked[day.dateString],
      selected: true,
      selectedColor: colors.primary,
    };
    
    setMarkedDates(newMarked);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Calendar</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Track your consistency
          </Text>
        </View>

        {/* Legend */}
        <View style={[styles.legendCard, { backgroundColor: colors.cardBg }]}>
          <Text style={[styles.legendTitle, { color: colors.text }]}>Completion Rate</Text>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>80%+</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>50-79%</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.error }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>Below 50%</Text>
            </View>
          </View>
        </View>

        {/* Calendar */}
        <View style={[styles.calendarCard, { backgroundColor: colors.cardBg }]}>
          <Calendar
            current={format(currentMonth, 'yyyy-MM-dd')}
            onDayPress={onDayPress}
            onMonthChange={onMonthChange}
            markedDates={markedDates}
            markingType="custom"
            theme={{
              backgroundColor: colors.cardBg,
              calendarBackground: colors.cardBg,
              textSectionTitleColor: colors.textSecondary,
              selectedDayBackgroundColor: colors.primary,
              selectedDayTextColor: '#ffffff',
              todayTextColor: colors.primary,
              dayTextColor: colors.text,
              textDisabledColor: colors.textSecondary + '50',
              monthTextColor: colors.text,
              textMonthFontSize: 18,
              textMonthFontWeight: 'bold',
              arrowColor: colors.primary,
              'stylesheet.calendar.header': {
                header: {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                  marginHorizontal: 10,
                  alignItems: 'center',
                },
              },
            }}
          />
        </View>

        {/* Stats */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.cardBg }]}>
            <Ionicons name="flame" size={32} color={colors.accent} />
            <Text style={[styles.statValue, { color: colors.text }]}>12</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Day Streak</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.cardBg }]}>
            <Ionicons name="checkmark-circle" size={32} color={colors.success} />
            <Text style={[styles.statValue, { color: colors.text }]}>247</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Completed</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.cardBg }]}>
            <Ionicons name="trophy" size={32} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]}>85%</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>This Month</Text>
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
  legendCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 14,
  },
  calendarCard: {
    borderRadius: 16,
    padding: 8,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
});
