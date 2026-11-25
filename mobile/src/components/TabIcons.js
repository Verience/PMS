import { View } from 'react-native';
import { AssetIcon } from './AssetIcon';
import { colors } from '../theme/colors';

function wrap(name, { size = 22, focused }) {
  return (
    <View
      style={{
        width: 40,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? colors.secondary : 'transparent',
      }}
    >
      <AssetIcon
        name={name}
        size={size}
        color={focused ? colors.white : colors.secondary}
      />
    </View>
  );
}

export function TabIconHome({ color, size = 22, focused }) {
  void color;
  return wrap('home', { size, focused });
}

export function TabIconBookings({ color, size = 22, focused }) {
  void color;
  return wrap('bookings', { size, focused });
}

export function TabIconStats({ color, size = 22, focused }) {
  void color;
  return wrap('stats', { size, focused });
}

export function TabIconProfile({ color, size = 22, focused }) {
  void color;
  return wrap('profile', { size, focused });
}

export function TabIconAlerts({ color, size = 22, focused }) {
  void color;
  return wrap('bell', { size, focused });
}

export function TabIconSettings({ color, size = 22, focused }) {
  void color;
  return wrap('settings', { size, focused });
}

export function TabIconEarnings({ color, size = 22, focused }) {
  void color;
  return wrap('earnings', { size, focused });
}
