import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import colors from '../theme/colors';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const LiveChatSettings: React.FC = () => {
  const [autoResolveEnabled, setAutoResolveEnabled] = useState(true);
  const [welcomeMessageEnabled, setWelcomeMessageEnabled] = useState(true);
  const [offHoursMessageEnabled, setOffHoursMessageEnabled] = useState(true);
  const [welcomeMessage, setWelcomeMessage] = useState(
    'Hi! Thanks for connecting. Someone from our team will get in touch soon.'
  );
  const [offHoursMessage, setOffHoursMessage] = useState(
    "Hi! Thanks for connecting. Our team is unavailable right now. We'll be back at 9am tomorrow."
  );
  const [workingHours, setWorkingHours] = useState<
    Record<string, { enabled: boolean; from: string; to: string }>
  >(
    Object.fromEntries(
      DAYS.map((day) => [
        day,
        day === 'Sun'
          ? { enabled: false, from: '', to: '' }
          : { enabled: true, from: '09:00 AM', to: '06:00 PM' },
      ])
    )
  );

  const ToggleSwitch: React.FC<{ value: boolean }> = ({ value }) => (
    <View style={[styles.toggleSwitch, value && styles.toggleSwitchOn]}>
      <View style={[styles.toggleThumb, value && styles.toggleThumbOn]} />
    </View>
  );

  const toggleDay = (day: string) => {
    setWorkingHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        enabled: !prev[day].enabled,
        ...(!prev[day].enabled ? { from: '09:00 AM', to: '06:00 PM' } : {}),
      },
    }));
  };

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Card 1: Auto Resolve Chats */}
      <View style={styles.card}>
        <View style={styles.cardContent}>
          <Text style={styles.sectionTitle}>Auto Resolve Chats</Text>
          <TouchableOpacity
            style={styles.toggleRow}
            activeOpacity={0.8}
            onPress={() => setAutoResolveEnabled((prev) => !prev)}
          >
            <ToggleSwitch value={autoResolveEnabled} />
            <Text style={styles.toggleLabel}>Disable auto resolve intervened chats.</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Card 2: Welcome Message & Off Hours Message */}
      <View style={[styles.card, styles.cardMultiSection]}>
        <View style={styles.sectionGroup}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Welcome Message</Text>
            <TouchableOpacity
              style={styles.toggleRowInline}
              activeOpacity={0.8}
              onPress={() => setWelcomeMessageEnabled((prev) => !prev)}
            >
              <ToggleSwitch value={welcomeMessageEnabled} />
            </TouchableOpacity>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.sectionDescription}>
              Message sent to users when they first connect
            </Text>
            <View
              style={[styles.messageInput, !welcomeMessageEnabled && styles.responseInputDisabled]}
            >
              <TextInput
                style={styles.messageTextInput}
                value={welcomeMessage}
                onChangeText={setWelcomeMessage}
                placeholder="Enter welcome message"
                placeholderTextColor={colors.textLight}
                editable={welcomeMessageEnabled}
                multiline
              />
            </View>
          </View>
        </View>
        <View style={styles.sectionGroup}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Off Hours Message</Text>
            <TouchableOpacity
              style={styles.toggleRowInline}
              activeOpacity={0.8}
              onPress={() => setOffHoursMessageEnabled((prev) => !prev)}
            >
              <ToggleSwitch value={offHoursMessageEnabled} />
            </TouchableOpacity>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.sectionDescription}>
              Configure automated reply for user's first query during off hours
            </Text>
            <View
              style={[styles.messageInput, !offHoursMessageEnabled && styles.responseInputDisabled]}
            >
              <TextInput
                style={styles.messageTextInput}
                value={offHoursMessage}
                onChangeText={setOffHoursMessage}
                placeholder="Enter off hours message"
                placeholderTextColor={colors.textLight}
                editable={offHoursMessageEnabled}
                multiline
              />
            </View>
          </View>
        </View>
      </View>

      {/* Card 3: Working Hours */}
      <View style={styles.card}>
        <View style={styles.cardContent}>
          <Text style={styles.sectionTitle}>Working Hours</Text>
          <View style={styles.workingHoursContainer}>
            {DAYS.map((day) => {
              const config = workingHours[day];

              return (
                <View key={day} style={styles.workingHoursRow}>
                  <View style={styles.dayCell}>
                    <Text style={styles.dayLabel}>{day}</Text>
                    <TouchableOpacity
                      style={styles.toggleRowInline}
                      activeOpacity={0.8}
                      onPress={() => toggleDay(day)}
                    >
                      <ToggleSwitch value={config.enabled} />
                    </TouchableOpacity>
                  </View>
                  {config.enabled ? (
                    <View style={styles.timeRangeCell}>
                      <View style={styles.timeInput}>
                        <TextInput
                          style={styles.timeInputText}
                          value={config.from}
                          onChangeText={(v) =>
                            setWorkingHours((prev) => ({
                              ...prev,
                              [day]: { ...prev[day], from: v },
                            }))
                          }
                          placeholder="09:00 AM"
                          placeholderTextColor={colors.textLight}
                        />
                      </View>
                      <Text style={styles.toLabel}>To</Text>
                      <View style={styles.timeInput}>
                        <TextInput
                          style={styles.timeInputText}
                          value={config.to}
                          onChangeText={(v) =>
                            setWorkingHours((prev) => ({
                              ...prev,
                              [day]: { ...prev[day], to: v },
                            }))
                          }
                          placeholder="06:00 PM"
                          placeholderTextColor={colors.textLight}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.closedCell}>
                      <Text style={styles.closedText}>Closed</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    gap: 24,
    paddingBottom: 48,
    paddingTop: 30,
    paddingLeft: 170,
    paddingRight: 170,
  },
  card: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: '#EAECF0',
    borderRadius: 24,
    padding: 48,
  },
  cardContent: {
    gap: 32,
  },
  cardMultiSection: {
    gap: 40,
  },
  sectionGroup: {
    gap: 32,
  },
  inputGroup: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  sectionDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: '#344054',
    fontFamily: '"Albert Sans"',
    lineHeight: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleRowInline: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#170F49',
    fontFamily: '"Albert Sans"',
  },
  toggleSwitch: {
    width: 40,
    height: 22,
    borderRadius: 12,
    backgroundColor: '#D0D5DD',
    paddingHorizontal: 2,
    justifyContent: 'center',
  },
  toggleSwitchOn: {
    backgroundColor: colors.primary,
  },
  toggleThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    transform: [{ translateX: 0 }],
  },
  toggleThumbOn: {
    transform: [{ translateX: 16 }],
  },
  messageInput: {
    backgroundColor: '#FCFCFD',
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  messageTextInput: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
    padding: 0,
    minHeight: 24,
  },
  responseInputDisabled: {
    opacity: 0.6,
  },
  workingHoursContainer: {
    backgroundColor: '#F5F7F9',
    borderRadius: 10,
    padding: 16,
    gap: 16,
  },
  workingHoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 70,
  },
  dayCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: 134,
  },
  dayLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
    width: 48,
  },
  timeRangeCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timeInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    justifyContent: 'center',
  },
  timeInputText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
    padding: 0,
  },
  toLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#475467',
    fontFamily: '"Albert Sans"',
    width: 68,
    textAlign: 'center',
  },
  closedCell: {
    flex: 1,
    justifyContent: 'center',
  },
  closedText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#475467',
    fontFamily: '"Albert Sans"',
  },
});

export default LiveChatSettings;
