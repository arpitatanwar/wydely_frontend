import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import colors from '../theme/colors';
import TrashIcon from './icons/TrashIcon';
type AgentStatus = 'online' | 'inactive';
type AgentRole = 'owner' | 'agent';

interface Agent {
  id: string;
  status: AgentStatus;
  name: string;
  email: string;
  role: AgentRole;
}

interface AgentsPageProps {
  onOpenAddAgentPanel?: () => void;
}

const AgentsPage: React.FC<AgentsPageProps> = ({ onOpenAddAgentPanel }) => {
  const [agents, setAgents] = useState<Agent[]>([
    { id: '1', status: 'online', name: 'Gungun jangra', email: 'Gungun@gmail.com', role: 'owner' },
    { id: '2', status: 'inactive', name: 'Abhishek Bajaj', email: '919827838928', role: 'agent' },
  ]);

  const removeAgent = (id: string) => {
    setAgents((prev) => prev.filter((a) => a.id !== id));
  };

  const StatusBadge: React.FC<{ status: AgentStatus }> = ({ status }) => (
    <View style={styles.statusBadge}>
      <View
        style={[
          styles.statusDot,
          status === 'online' ? styles.statusDotOnline : styles.statusDotInactive,
        ]}
      />
      <Text style={styles.statusText}>{status === 'online' ? 'Online' : 'Inactive'}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.addAgentButton}
          onPress={() => onOpenAddAgentPanel?.()}
        >
          <Text style={styles.addAgentIcon}>+</Text>
          <Text style={styles.addAgentText}>Add Agent</Text>
        </TouchableOpacity>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableScroll}>
          <View style={styles.table}>
            {/* Status column */}
            <View style={styles.column}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderText}>Status</Text>
              </View>
              {agents.map((agent, idx) => (
                <View
                  key={agent.id}
                  style={[styles.tableCell, idx % 2 === 1 && styles.tableCellAlt]}
                >
                  <StatusBadge status={agent.status} />
                </View>
              ))}
            </View>

            {/* Name column */}
            <View style={[styles.column, styles.columnName]}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderText}>Name</Text>
              </View>
              {agents.map((agent, idx) => (
                <View
                  key={agent.id}
                  style={[styles.tableCell, idx % 2 === 1 && styles.tableCellAlt]}
                >
                  <Text style={styles.tableCellText}>{agent.name}</Text>
                </View>
              ))}
            </View>

            {/* Email ID column */}
            <View style={[styles.column, styles.columnEmail]}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderText}>Email ID</Text>
              </View>
              {agents.map((agent, idx) => (
                <View
                  key={agent.id}
                  style={[styles.tableCell, idx % 2 === 1 && styles.tableCellAlt]}
                >
                  <Text style={styles.tableCellText}>{agent.email}</Text>
                </View>
              ))}
            </View>

            {/* Role column */}
            <View style={[styles.column, styles.columnRole]}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderText}>Role</Text>
              </View>
              {agents.map((agent, idx) => (
                <View
                  key={agent.id}
                  style={[styles.tableCell, idx % 2 === 1 && styles.tableCellAlt]}
                >
                  <Text style={styles.tableCellText}>
                    {agent.role === 'owner' ? 'Owner' : 'Agent'}
                  </Text>
                </View>
              ))}
            </View>

            {/* Actions column */}
            <View style={[styles.column, styles.columnActions]}>
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderText, styles.tableHeaderInvisible]}>Role</Text>
              </View>
              {agents.map((agent, idx) => (
                <View
                  key={agent.id}
                  style={[
                    styles.tableCell,
                    styles.tableCellActions,
                    idx % 2 === 1 && styles.tableCellAlt,
                  ]}
                >
                  {agent.role !== 'owner' && (
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => removeAgent(agent.id)}
                    >
                      <TrashIcon size={16} color="#98A2B3" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>

    </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
    gap: 40,
  },
  tableScroll: {
    flexGrow: 0,
  },
  addAgentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 28,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#344054',
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  addAgentIcon: {
    fontSize: 14,
    color: '#344054',
    fontWeight: '500',
  },
  addAgentText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  table: {
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(28, 28, 28, 0.05)',
    minWidth: 900,
  },
  column: {
    width: 112,
    minWidth: 112,
  },
  columnName: {
    width: 221,
    minWidth: 221,
  },
  columnEmail: {
    width: 220,
    minWidth: 220,
  },
  columnRole: {
    width: 270,
    minWidth: 270,
  },
  columnActions: {
    width: 120,
    minWidth: 120,
  },
  tableHeader: {
    height: 40,
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(28, 28, 28, 0.2)',
  },
  tableHeaderText: {
    fontSize: 12,
    color: 'rgba(28, 28, 28, 0.4)',
    fontFamily: '"Albert Sans"',
  },
  tableHeaderInvisible: {
    opacity: 0,
  },
  tableCell: {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(28, 28, 28, 0.05)',
  },
  tableCellAlt: {
    backgroundColor: '#F7F9FB',
  },
  tableCellActions: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableCellText: {
    fontSize: 12,
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotOnline: {
    backgroundColor: '#22C55E',
  },
  statusDotInactive: {
    backgroundColor: '#98A2B3',
  },
  statusText: {
    fontSize: 12,
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  deleteButton: {
    padding: 4,
  },
});

export default AgentsPage;
