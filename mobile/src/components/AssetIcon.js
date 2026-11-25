import IconHome from '../assets/decor/icons/icon-home.svg';
import IconBookings from '../assets/decor/icons/icon-bookings.svg';
import IconBell from '../assets/decor/icons/icon-bell.svg';
import IconProfile from '../assets/decor/icons/icon-profile.svg';
import IconStats from '../assets/decor/icons/icon-stats.svg';
import IconEarnings from '../assets/decor/icons/icon-earnings.svg';
import IconSettings from '../assets/decor/icons/icon-settings.svg';
import IconLive from '../assets/decor/icons/icon-live.svg';
import IconReview from '../assets/decor/icons/icon-review.svg';
import IconAddParking from '../assets/decor/icons/icon-add-parking.svg';
import IconPlus from '../assets/decor/icons/icon-plus.svg';
import IconArrow from '../assets/decor/icons/icon-arrow.svg';
import IconChevron from '../assets/decor/icons/icon-chevron.svg';
import { colors } from '../theme/colors';

const ICONS = {
  home: IconHome,
  bookings: IconBookings,
  bell: IconBell,
  profile: IconProfile,
  stats: IconStats,
  earnings: IconEarnings,
  settings: IconSettings,
  live: IconLive,
  review: IconReview,
  addParking: IconAddParking,
  plus: IconPlus,
  arrow: IconArrow,
  chevron: IconChevron,
};

/** Asset SVG icon from `src/assets/decor/icons`. */
export function AssetIcon({
  name,
  size = 24,
  color = colors.secondary,
  style,
}) {
  const Svg = ICONS[name];
  if (!Svg) return null;
  return (
    <Svg
      width={size}
      height={size}
      color={color}
      stroke={color}
      style={style}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}

export {
  IconHome,
  IconBookings,
  IconBell,
  IconProfile,
  IconStats,
  IconEarnings,
  IconSettings,
  IconLive,
  IconReview,
  IconAddParking,
  IconPlus,
  IconArrow,
  IconChevron,
};
