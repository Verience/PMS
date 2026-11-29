import LightWave from '../assets/decor/lines/light-wave-line.svg';

/** Decorative wave / line SVG (light wave asset). */
export function DecorWave({
  width = 180,
  height = 24,
  opacity = 0.45,
  style,
}) {
  return (
    <LightWave
      width={width}
      height={height}
      opacity={opacity}
      style={style}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
