import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import colors from '../theme/colors';

const OptinManagement: React.FC = () => {
  const [apiCampaignOptOutEnabled, setApiCampaignOptOutEnabled] = useState(true);
  const [optOutKeywordsDropdownOpen, setOptOutKeywordsDropdownOpen] = useState(false);
  const [optInKeywordsDropdownOpen, setOptInKeywordsDropdownOpen] = useState(false);
  const [optOutResponseEnabled, setOptOutResponseEnabled] = useState(true);
  const [optInResponseEnabled, setOptInResponseEnabled] = useState(true);
  const [optOutKeyword, setOptOutKeyword] = useState('Stop');
  const [optInKeyword, setOptInKeyword] = useState('Allow');
  const [optOutResponseText, setOptOutResponseText] = useState(
    'You have been opted-out of your future communications'
  );
  const [optInResponseText, setOptInResponseText] = useState(
    'Thanks, You have been opted-in of your future communications'
  );

  const optOutKeywordOptions = ['Stop', 'Unsubscribe', 'Opt out', 'Cancel'];
  const optInKeywordOptions = ['Allow', 'Subscribe', 'Opt in', 'Yes'];

  const ToggleSwitch: React.FC<{ value: boolean }> = ({ value }) => (
    <View style={[styles.toggleSwitch, value && styles.toggleSwitchOn]}>
      <View style={[styles.toggleThumb, value && styles.toggleThumbOn]} />
    </View>
  );

  const KeywordDropdown: React.FC<{
    value: string;
    options: string[];
    isOpen: boolean;
    onToggle: () => void;
    onSelect: (v: string) => void;
  }> = ({ value, options, isOpen, onToggle, onSelect }) => (
    <View style={styles.dropdownWrapper}>
      <TouchableOpacity style={styles.keywordInput} onPress={onToggle} activeOpacity={0.7}>
        <Text style={styles.keywordInputText}>{value}</Text>
        <Text style={styles.chevron}>▼</Text>
      </TouchableOpacity>
      {isOpen && (
        <View style={styles.dropdownMenu}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt}
              style={[styles.dropdownItem, value === opt && styles.dropdownItemSelected]}
              onPress={() => {
                onSelect(opt);
                onToggle();
              }}
            >
              <Text
                style={[styles.dropdownItemText, value === opt && styles.dropdownItemTextSelected]}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Card 1: API Campaign Opt-out */}
      <View style={styles.card}>
        <View style={styles.cardContent}>
          <Text style={styles.sectionTitle}>API Campaign Opt-out</Text>
          <TouchableOpacity
            style={styles.toggleRow}
            activeOpacity={0.8}
            onPress={() => setApiCampaignOptOutEnabled((prev) => !prev)}
          >
            <ToggleSwitch value={apiCampaignOptOutEnabled} />
            <Text style={styles.toggleLabel}>
              Enable this if you don't wish to send api campaign to opted-out contacts
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Card 2: Opt-out Keywords & Response */}
      <View style={[styles.card, styles.cardMultiSection]}>
        <View style={styles.sectionGroup}>
          <Text style={styles.sectionTitle}>Opt-out Keywords</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.sectionDescription}>
              The user will have to type exactly one of these messages on which they should be
              automatically opted-out
            </Text>
            <KeywordDropdown
              value={optOutKeyword}
              options={optOutKeywordOptions}
              isOpen={optOutKeywordsDropdownOpen}
              onToggle={() => setOptOutKeywordsDropdownOpen((prev) => !prev)}
              onSelect={setOptOutKeyword}
            />
          </View>
        </View>
        <View style={styles.sectionGroup}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Opt-out Response</Text>
            <TouchableOpacity
              style={styles.toggleRowInline}
              activeOpacity={0.8}
              onPress={() => setOptOutResponseEnabled((prev) => !prev)}
            >
              <ToggleSwitch value={optOutResponseEnabled} />
            </TouchableOpacity>
          </View>
          <View
            style={[styles.responseInput, !optOutResponseEnabled && styles.responseInputDisabled]}
          >
            <TextInput
              style={styles.responseTextInput}
              value={optOutResponseText}
              onChangeText={setOptOutResponseText}
              placeholder="Enter opt-out response message"
              placeholderTextColor={colors.textLight}
              editable={optOutResponseEnabled}
            />
          </View>
        </View>
      </View>

      {/* Card 3: Opt-in Keyword & Response */}
      <View style={[styles.card, styles.cardMultiSection]}>
        <View style={styles.sectionGroup}>
          <Text style={styles.sectionTitle}>Opt-in Keyword</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.sectionDescription}>
              The user will have to type exactly one of these messages on which they should be
              automatically opted-in
            </Text>
            <KeywordDropdown
              value={optInKeyword}
              options={optInKeywordOptions}
              isOpen={optInKeywordsDropdownOpen}
              onToggle={() => setOptInKeywordsDropdownOpen((prev) => !prev)}
              onSelect={setOptInKeyword}
            />
          </View>
        </View>
        <View style={styles.sectionGroup}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Opt-in Response</Text>
            <TouchableOpacity
              style={styles.toggleRowInline}
              activeOpacity={0.8}
              onPress={() => setOptInResponseEnabled((prev) => !prev)}
            >
              <ToggleSwitch value={optInResponseEnabled} />
            </TouchableOpacity>
          </View>
          <View
            style={[styles.responseInput, !optInResponseEnabled && styles.responseInputDisabled]}
          >
            <TextInput
              style={styles.responseTextInput}
              value={optInResponseText}
              onChangeText={setOptInResponseText}
              placeholder="Enter opt-in response message"
              placeholderTextColor={colors.textLight}
              editable={optInResponseEnabled}
            />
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
  dropdownWrapper: {
    width: '100%',
  },
  keywordInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
  },
  keywordInputText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
  },
  chevron: {
    fontSize: 12,
    color: colors.textLight,
  },
  dropdownMenu: {
    marginTop: 4,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dropdownItemSelected: {
    backgroundColor: 'rgba(21, 90, 3, 0.08)',
  },
  dropdownItemText: {
    fontSize: 14,
    color: colors.text,
    fontFamily: '"Albert Sans"',
  },
  dropdownItemTextSelected: {
    fontWeight: '600',
    color: colors.primary,
  },
  responseInput: {
    backgroundColor: '#FCFCFD',
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
  },
  responseTextInput: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
    padding: 0,
  },
  responseInputDisabled: {
    opacity: 0.6,
  },
});

export default OptinManagement;
