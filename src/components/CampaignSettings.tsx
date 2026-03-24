import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import colors from '../theme/colors';

const CampaignSettings: React.FC = () => {
  const [autoPauseEnabled, setAutoPauseEnabled] = useState(true);

  const ToggleSwitch: React.FC<{ value: boolean }> = ({ value }) => (
    <View style={[styles.toggleSwitch, value && styles.toggleSwitchOn]}>
      <View style={[styles.toggleThumb, value && styles.toggleThumbOn]} />
    </View>
  );

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <View style={styles.cardContent}>
          <Text style={styles.sectionTitle}>
            Auto-pause campaigns on category change (Utility → Marketing)
          </Text>
          <TouchableOpacity
            style={styles.toggleRow}
            activeOpacity={0.8}
            onPress={() => setAutoPauseEnabled((prev) => !prev)}
          >
            <ToggleSwitch value={autoPauseEnabled} />
            <Text style={styles.toggleLabel}>
              Disable this to keep campaigns running even when Meta changes their template category
              from Utility to Marketing.
            </Text>
          </TouchableOpacity>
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
  sectionTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
});

export default CampaignSettings;
