import { ScrollView, View } from 'react-native';
import { ComingSoonPanel } from '../components/ComingSoonPanel';
import { ScreenChrome } from '../components/ScreenChrome';
import { TabIconBookings } from '../components/TabIcons';
import { colors } from '../theme/colors';

export function BookingsScreen() {
  return (
    <ScreenChrome
      title="Bookings"
      subtitle="Upcoming, active and past stays"
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <ComingSoonPanel
            title="Booking management"
            body="Accept, reject and manage driver bookings will appear here in Phase 5."
            icon={<TabIconBookings color={colors.primary} size={28} />}
          />
        </View>
      </ScrollView>
    </ScreenChrome>
  );
}
