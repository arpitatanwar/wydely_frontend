import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Animated,
  Easing,
  Modal,
} from 'react-native';
import colors from '../theme/colors';
import CloseIcon from './icons/CloseIcon';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onAgentAdded?: () => void;
};

const ROLE_OPTIONS = [
  { id: 'owner', label: 'Owner' },
  { id: 'agent', label: 'Agent' },
];

const AddAgentSidePanel: React.FC<Props> = ({ isOpen, onClose, onAgentAdded }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [role, setRole] = useState<'owner' | 'agent'>('agent');
  const [password, setPassword] = useState('');
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isOpen ? 1 : 0,
      duration: isOpen ? 250 : 200,
      easing: isOpen ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isOpen, slideAnim]);

  const panelTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [520, 0],
  });

  const overlayOpacity = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const handleClose = () => {
    setIsRoleDropdownOpen(false);
    setName('');
    setEmail('');
    setMobileNumber('');
    setRole('agent');
    setPassword('');
    setLoginEmail('');
    onClose();
  };

  const handleAddAgent = () => {
    // TODO: API call to add agent
    onAgentAdded?.();
    handleClose();
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={[styles.sidePanelOverlay, { opacity: overlayOpacity }]}
      >
        <TouchableOpacity style={styles.overlayTouchable} activeOpacity={1} onPress={handleClose} />
        <Animated.View
          style={[
            styles.sidePanel,
            {
              transform: [{ translateX: panelTranslateX }],
            },
          ]}
        >
          {/* Header */}
          <View style={styles.sidePanelHeader}>
            <TouchableOpacity onPress={handleClose} style={styles.sidePanelCloseButton}>
              <CloseIcon width={24} height={24} color="#1C1C1C" />
            </TouchableOpacity>
            <Text style={styles.sidePanelTitle}>Add Agent</Text>
          </View>
          <View style={styles.headerDivider} />

          {/* Content */}
          <ScrollView
            style={styles.sidePanelScroll}
            contentContainerStyle={styles.sidePanelScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.formCard}>
              {/* Row 1: Name, Email ID */}
              <View style={styles.formRow}>
                <View style={styles.fieldGroup}>
                  <View style={styles.fieldLabelRow}>
                    <Text style={styles.fieldLabel}>
                      Name<Text style={styles.fieldRequired}>*</Text>
                    </Text>
                    <Text style={styles.charCount}>{name.length}/100 characters</Text>
                  </View>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="User Name"
                    placeholderTextColor="#98A2B3"
                    value={name}
                    onChangeText={setName}
                    maxLength={100}
                  />
                </View>
                <View style={styles.fieldGroup}>
                  <View style={styles.fieldLabelRow}>
                    <Text style={styles.fieldLabel}>
                      Email ID<Text style={styles.fieldRequired}>*</Text>
                    </Text>
                  </View>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="example@gmail.com"
                    placeholderTextColor="#98A2B3"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                  />
                </View>
              </View>

              {/* Row 2: Mobile Number, Role */}
              <View style={styles.formRow}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>
                    Mobile Number<Text style={styles.fieldRequired}>*</Text>
                  </Text>
                  <View style={styles.mobileInputWrapper}>
                    <Text style={styles.mobilePrefix}>+91</Text>
                    <TextInput
                      style={styles.mobileInput}
                      placeholder="Enter WhatsApp Number"
                      placeholderTextColor="#98A2B3"
                      value={mobileNumber}
                      onChangeText={setMobileNumber}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Role</Text>
                  <TouchableOpacity
                    style={styles.roleDropdown}
                    onPress={() => setIsRoleDropdownOpen((prev) => !prev)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.roleDropdownText}>
                      {role === 'owner' ? 'Owner' : 'Agent'}
                    </Text>
                    <Text style={styles.chevron}>▼</Text>
                  </TouchableOpacity>
                  {isRoleDropdownOpen && (
                    <View style={styles.dropdownMenu}>
                      {ROLE_OPTIONS.map((opt) => (
                        <TouchableOpacity
                          key={opt.id}
                          style={[
                            styles.dropdownItem,
                            role === opt.id && styles.dropdownItemSelected,
                          ]}
                          onPress={() => {
                            setRole(opt.id as 'owner' | 'agent');
                            setIsRoleDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              role === opt.id && styles.dropdownItemTextSelected,
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>

              {/* Row 3: Login Email ID, Password */}
              <View style={styles.formRow}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Login Email ID</Text>
                  <TextInput
                    style={styles.fieldInput}
                    editable={true}
                    placeholder="Enter Login Email ID"
                    placeholderTextColor="#98A2B3"
                    value={loginEmail}
                    onChangeText={setLoginEmail}
                  />
                </View>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Password</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="Enter Password here"
                    placeholderTextColor="#98A2B3"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                </View>
              </View>
            </View>

            {/* Footer - just below form */}
            <View style={styles.footer}>
              <TouchableOpacity style={styles.cancelButton} onPress={handleClose}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addButton} onPress={handleAddAgent}>
                <Text style={styles.addButtonText}>Add Agent</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  sidePanelOverlay: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
  },
  overlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sidePanel: {
    width: 1040,
    maxWidth: '100%',
    height: '100%',
    backgroundColor: '#F9FBFC',
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: -8, height: 0 },
    elevation: 8,
  },
  sidePanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 19,
    paddingBottom: 0,
  },
  sidePanelTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#101828',
    fontFamily: '"Albert Sans"',
  },
  sidePanelCloseButton: {
    padding: 4,
  },
  headerDivider: {
    height: 2,
    backgroundColor: '#F5F5F5',
    marginTop: 16,
    marginHorizontal: 0,
  },
  sidePanelScroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  sidePanelScrollContent: {
    padding: 24,
    paddingBottom: 24,
  },
  formCard: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: '#EAECF0',
    borderRadius: 24,
    padding: 48,
    gap: 24,
  },
  formRow: {
    flexDirection: 'row',
    gap: 24,
  },
  fieldGroup: {
    flex: 1,
    gap: 12,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  fieldRequired: {
    color: '#FF0004',
  },
  charCount: {
    fontSize: 14,
    color: '#98A2B3',
    fontFamily: '"Albert Sans"',
  },
  fieldInput: {
    height: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    fontSize: 14,
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
  },
  fieldInputDisabled: {
    backgroundColor: '#F5F7F9',
    color: '#182230',
  },
  mobileInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    gap: 8,
  },
  mobilePrefix: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
  },
  mobileInput: {
    flex: 1,
    fontSize: 14,
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
    padding: 0,
  },
  roleDropdown: {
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
  roleDropdownText: {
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
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#D0D5DD',
  },
  cancelButton: {
    height: 36,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  addButton: {
    height: 36,
    paddingHorizontal: 20,
    backgroundColor: '#155A03',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
    fontFamily: '"Albert Sans"',
  },
});

export default AddAgentSidePanel;
