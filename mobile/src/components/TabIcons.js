import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * Sheet-matched line icons (24px / 2px stroke).
 * Drawn with react-native-svg so tab tint color always applies.
 * Source assets: `src/assets/icons/*.svg` + `parkar-icon-sheet.jpg`.
 */
const STROKE = 2;

function base(color, size) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    accessible: false,
    importantForAccessibility: 'no',
  };
}

function s(color) {
  return {
    stroke: color,
    strokeWidth: STROKE,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };
}

/** Sheet: Home */
export function TabIconHome({ color, size = 24 }) {
  return (
    <Svg {...base(color, size)}>
      <Path
        d="M4 10.75L12 4l8 6.75V19.5a1 1 0 0 1-1 1h-4.75v-5.5h-4.5v5.5H5a1 1 0 0 1-1-1v-8.75Z"
        {...s(color)}
      />
    </Svg>
  );
}

export function TabIconAddSpace(props) {
  return <TabIconHome {...props} />;
}

/** Sheet: Calendar */
export function TabIconBookings({ color, size = 24 }) {
  return (
    <Svg {...base(color, size)}>
      <Rect x="3.5" y="5" width="17" height="15.5" rx="2.5" {...s(color)} />
      <Path d="M8 3.5v3.2M16 3.5v3.2M3.5 10h17" {...s(color)} />
      <Path
        d="M8 13.2h2.2M11.9 13.2h2.2M15.8 13.2H18M8 16.4h2.2M11.9 16.4h2.2M15.8 16.4H18"
        {...s(color)}
      />
    </Svg>
  );
}

/** Sheet: Bell */
export function TabIconAlerts({ color, size = 24 }) {
  return (
    <Svg {...base(color, size)}>
      <Path
        d="M6.2 16.4V10.8a5.8 5.8 0 0 1 11.6 0v5.6l1.5 2.1H4.7l1.5-2.1Z"
        {...s(color)}
      />
      <Path d="M10.2 19.6a1.9 1.9 0 0 0 3.6 0" {...s(color)} />
    </Svg>
  );
}

/** Sheet: Filter */
export function TabIconSettings({ color, size = 24 }) {
  return (
    <Svg {...base(color, size)}>
      <Path d="M4 7h16M4 12h16M4 17h16" {...s(color)} />
      <Circle cx="8.5" cy="7" r="2.15" fill={color} />
      <Circle cx="15.5" cy="12" r="2.15" fill={color} />
      <Circle cx="10.5" cy="17" r="2.15" fill={color} />
    </Svg>
  );
}

/** Sheet: User (Settings → Profile) */
export function TabIconProfile({ color, size = 24 }) {
  return (
    <Svg {...base(color, size)}>
      <Circle cx="12" cy="8.2" r="3.4" {...s(color)} />
      <Path
        d="M5.2 19.2c1.3-3.2 3.7-4.8 6.8-4.8s5.5 1.6 6.8 4.8"
        {...s(color)}
      />
    </Svg>
  );
}

/** Sheet: Wallet (Earnings) */
export function TabIconEarnings({ color, size = 24 }) {
  return (
    <Svg {...base(color, size)}>
      <Rect x="3.5" y="6" width="17" height="13" rx="2.5" {...s(color)} />
      <Path d="M3.5 10h17" {...s(color)} />
      <Circle cx="16.5" cy="14.5" r="1.25" fill={color} />
    </Svg>
  );
}
