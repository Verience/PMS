import { ScrollView, View } from 'react-native';
import { ComingSoonPanel } from '../components/ComingSoonPanel';
import { ScreenChrome } from '../components/ScreenChrome';
import { TabIconStats } from '../components/TabIcons';
import { colors } from '../theme/colors';

export function EarningsScreen() {
  return (
    <ScreenChrome title="Stats" subtitle="Gross, commission and payouts">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <ComingSoonPanel
            title="Earnings overview"
            body="Settlements, commissions and payout history will appear here once payments go live."
            icon={<TabIconStats color={colors.primary} size={28} />}
          />
        </View>
      </ScrollView>
    </ScreenChrome>
  );
}
