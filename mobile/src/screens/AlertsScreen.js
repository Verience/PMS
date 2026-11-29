import { ScrollView, View } from 'react-native';
import { ComingSoonPanel } from '../components/ComingSoonPanel';
import { ScreenChrome } from '../components/ScreenChrome';
import { TabIconAlerts } from '../components/TabIcons';
import { colors } from '../theme/colors';

export function AlertsScreen() {
  return (
    <ScreenChrome title="Alerts" subtitle="Reviews, bookings and system notes">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <ComingSoonPanel
            title="You’re all caught up"
            body="Approval updates, booking requests and check-in reminders will show here when notifications are connected."
            icon={<TabIconAlerts color={colors.primary} size={28} />}
          />
        </View>
      </ScrollView>
    </ScreenChrome>
  );
}
