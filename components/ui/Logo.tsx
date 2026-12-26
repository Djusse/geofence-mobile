import Svg, { Circle, G, Mask, Path, Rect } from 'react-native-svg';

import { colors } from '@/constants/theme';

interface LogoProps {
  size?: number;
  /** Couleur de l'hexagone (bleu nuit par défaut, blanc sur fond sombre). Le repère reste orange. */
  color?: string;
}

const ACCENT = '#FF6B35';
const PIN = 'M370 282 L303.1 187.4 A82 82 0 1 1 436.9 187.4 Z';
const HEX = 'M388 318 L388 370 L232 460 L76 370 L76 190 L232 100 L244 107';

export function Logo({ size = 48, color = colors.primaryDark }: LogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512" accessibilityLabel="Yowfencer">
      <Mask id="yf-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
        <Rect width="512" height="512" fill="white" />
        <Path d={PIN} fill="black" stroke="black" strokeWidth={28} />
        <Circle cx={370} cy={140} r={32.8} fill="black" />
      </Mask>
      <G mask="url(#yf-cut)">
        <Path d={HEX} fill="none" stroke={color} strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={232} cy={280} r={38} fill={color} />
      </G>
      <Path d={PIN} fill={ACCENT} />
      <Circle cx={370} cy={140} r={32.8} fill="#FFFFFF" />
    </Svg>
  );
}

export default Logo;
