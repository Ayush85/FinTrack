import React, {useState} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {TRANSACTION_CATEGORIES} from '../constants';
import {
  AccountSummary,
  ALL_SPENDING,
  BudgetProgress,
} from '../services/insights';
import {formatAmount, parseAmountInput} from '../utils';
import {useTheme, useThemedStyles} from '../state/settings';
import {Palette} from '../theme';
import {Sheet} from './ui/Sheet';
import {Chip} from './ui/Chip';
import {Button} from './ui/Button';

interface InsightsViewProps {
  budgets: BudgetProgress[];
  accounts: AccountSummary[];
  onSetBudget: (key: string, limit: number) => void;
  /** Extra sections from later features (charts, recurring). */
  children?: React.ReactNode;
}

const BUDGET_KEYS = [ALL_SPENDING, ...Object.values(TRANSACTION_CATEGORIES)];

export const InsightsView: React.FC<InsightsViewProps> = ({
  budgets,
  accounts,
  onSetBudget,
  children,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const [editing, setEditing] = useState<string | null>(null);
  const [text, setText] = useState('');
  const open = (key: string, limit?: number) => {
    setEditing(key);
    setText(limit ? String(limit) : '');
  };
  const unused = BUDGET_KEYS.filter(k => !budgets.some(b => b.key === k));
  const barColor = (b: BudgetProgress) =>
    b.status === 'over'
      ? colors.debit
      : b.status === 'warn'
      ? colors.warning
      : colors.credit;
  const limit = parseAmountInput(text);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Insights</Text>

      <Text style={styles.section}>Budgets this month</Text>
      {budgets.map(b => (
        <Pressable
          key={b.key}
          style={styles.card}
          accessibilityRole="button"
          onPress={() => open(b.key, b.limit)}>
          <View style={styles.rowBetween}>
            <Text style={styles.name}>{b.key}</Text>
            <Text
              style={[styles.value, b.status !== 'ok' && {color: barColor(b)}]}>
              {formatAmount(b.spent)} / {formatAmount(b.limit)}
            </Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.min(b.ratio, 1) * 100}%`,
                  backgroundColor: barColor(b),
                },
              ]}
            />
          </View>
          {b.status !== 'ok' ? (
            <Text style={[styles.hint, {color: barColor(b)}]}>
              {b.status === 'over'
                ? 'Over budget'
                : `${Math.round(b.ratio * 100)}% used`}
            </Text>
          ) : null}
        </Pressable>
      ))}
      {unused.length ? (
        <View style={styles.wrap}>
          {unused.map(k => (
            <Chip key={k} label={`+ ${k}`} onPress={() => open(k)} />
          ))}
        </View>
      ) : null}

      <Text style={styles.section}>Accounts this month</Text>
      {accounts.length === 0 ? (
        <Text style={styles.hint}>No transactions this month.</Text>
      ) : null}
      {accounts.map(a => (
        <View key={a.account} style={[styles.card, styles.rowBetween]}>
          <Text style={[styles.name, styles.flex]} numberOfLines={1}>
            {a.account}
          </Text>
          <View style={styles.right}>
            <Text style={[styles.value, {color: colors.debit}]}>
              ▲ {formatAmount(a.spent)}
            </Text>
            <Text style={[styles.value, {color: colors.credit}]}>
              ▼ {formatAmount(a.received)}
            </Text>
          </View>
        </View>
      ))}

      {children}

      <Sheet
        visible={editing !== null}
        title={editing ?? ''}
        onClose={() => setEditing(null)}>
        <Text style={styles.hint}>
          Monthly limit (NPR). You'll see a warning at 80%.
        </Text>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          keyboardType="decimal-pad"
          placeholder="0.00"
          placeholderTextColor={colors.textLight}
          accessibilityLabel="Monthly limit"
          autoFocus
        />
        <Button
          label="Save"
          disabled={limit === null}
          onPress={() => {
            if (editing && limit !== null) {
              onSetBudget(editing, limit);
            }
            setEditing(null);
          }}
        />
        {editing && budgets.some(b => b.key === editing) ? (
          <Button
            label="Remove budget"
            kind="danger"
            onPress={() => {
              onSetBudget(editing, 0);
              setEditing(null);
            }}
          />
        ) : null}
      </Sheet>
    </ScrollView>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    container: {padding: 16, paddingTop: 24, paddingBottom: 48},
    title: {
      color: c.text,
      fontSize: 26,
      fontWeight: 'bold',
      marginLeft: 4,
      marginBottom: 8,
    },
    section: {
      color: c.text,
      fontSize: 17,
      fontWeight: '700',
      marginTop: 16,
      marginBottom: 6,
      marginLeft: 4,
    },
    card: {
      backgroundColor: c.card,
      borderRadius: 12,
      padding: 14,
      marginVertical: 5,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    flex: {flex: 1, marginRight: 8},
    right: {alignItems: 'flex-end'},
    name: {color: c.text, fontSize: 15, fontWeight: '600'},
    value: {color: c.textSecondary, fontSize: 14},
    track: {
      height: 8,
      borderRadius: 4,
      backgroundColor: c.input,
      marginTop: 10,
      overflow: 'hidden',
    },
    fill: {height: 8, borderRadius: 4},
    hint: {color: c.textMuted, fontSize: 13, marginTop: 6},
    wrap: {flexDirection: 'row', flexWrap: 'wrap', marginTop: 4},
    input: {
      backgroundColor: c.input,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: c.text,
      fontSize: 16,
      marginVertical: 10,
    },
  });
