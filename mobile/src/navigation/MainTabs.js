import { Text, TouchableOpacity, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DashboardScreen } from '../screens/DashboardScreen';
import { BookingsScreen } from '../screens/BookingsScreen';
import { EarningsScreen } from '../screens/EarningsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { AlertsScreen } from '../screens/AlertsScreen';
import {
  TabIconHome,
  TabIconBookings,
  TabIconStats,
  TabIconProfile,
} from '../components/TabIcons';
import { createParkingLocation, ApiError } from '../api';
import { colors } from '../theme/colors';

const Tab = createBottomTabNavigator();

function AddPlaceholder() {
  return <View style={{ flex: 1, backgroundColor: colors.surface }} />;
}

async function startAddParking(navigation) {
  try {
    const result = await createParkingLocation();
    const id = result.data?.location?.id;
    navigation.getParent()?.navigate('ParkingOnboarding', { id });
  } catch (err) {
    const message =
      err instanceof ApiError ? err.message : 'Could not start onboarding.';
    console.warn(message);
  }
}

export function MainTabs() {
  const insets = useSafeAreaInsets();
  const bottomGap = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.secondary,
        tabBarInactiveTintColor: '#8A9A95',
        tabBarHideOnKeyboard: true,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          marginTop: 1,
          marginBottom: 0,
          lineHeight: 11,
        },
        tabBarIconStyle: {
          marginTop: 2,
          marginBottom: -2,
        },
        tabBarItemStyle: {
          paddingTop: 2,
          paddingBottom: 0,
          height: 48,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: bottomGap,
          height: 54,
          paddingTop: 0,
          paddingBottom: 2,
          paddingHorizontal: 4,
          backgroundColor: '#F3FBF6',
          borderTopWidth: 0,
          borderWidth: 1.5,
          borderColor: 'rgba(14,59,53,0.18)',
          borderRadius: 26,
          elevation: 12,
          shadowColor: '#0E3B35',
          shadowOpacity: 0.12,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <TabIconHome color={color} size={22} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Bookings"
        component={BookingsScreen}
        options={{
          title: 'Bookings',
          tabBarIcon: ({ color, focused }) => (
            <TabIconBookings color={color} size={22} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Add"
        component={AddPlaceholder}
        options={({ navigation }) => ({
          title: '',
          tabBarLabel: () => null,
          tabBarIcon: () => null,
          tabBarItemStyle: {
            height: 54,
            paddingTop: 0,
            paddingBottom: 0,
          },
          tabBarButton: () => (
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => void startAddParking(navigation)}
                accessibilityRole="button"
                accessibilityLabel="Add parking"
                style={{
                  top: -12,
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: colors.secondary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 3,
                  borderColor: '#F3FBF6',
                  shadowColor: colors.secondaryDeep,
                  shadowOpacity: 0.28,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: 5,
                }}
              >
                <Text
                  style={{
                    color: colors.white,
                    fontSize: 26,
                    fontWeight: '500',
                    marginTop: -1,
                  }}
                >
                  +
                </Text>
              </TouchableOpacity>
            </View>
          ),
        })}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            void startAddParking(navigation);
          },
        })}
      />
      <Tab.Screen
        name="Stats"
        component={EarningsScreen}
        options={{
          title: 'Stats',
          tabBarIcon: ({ color, focused }) => (
            <TabIconStats color={color} size={22} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Account"
        component={SettingsScreen}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <TabIconProfile color={color} size={22} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Alerts"
        component={AlertsScreen}
        options={{
          href: null,
          tabBarButton: () => null,
          tabBarItemStyle: { display: 'none', width: 0, height: 0 },
        }}
      />
    </Tab.Navigator>
  );
}
