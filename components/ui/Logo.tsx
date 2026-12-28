import Svg, { Circle, G, Mask, Path, Rect } from 'react-native-svg';

import { colors } from '@/constants/theme';

interface LogoProps {
  /** Hauteur du logo. */
  size?: number;
  /** Ajoute le nom à droite du symbole. */
  withName?: boolean;
  /** Couleur de l'hexagone (bleu nuit par défaut, blanc sur fond sombre). Le repère reste orange. */
  color?: string;
}

const ACCENT = '#FF6B35';
const PIN = 'M370 282 L303.1 187.4 A82 82 0 1 1 436.9 187.4 Z';
const HEX = 'M388 318 L388 370 L232 460 L76 370 L76 190 L232 100 L244 107';

/** Lettres de « Yowfencer », reprises de `logo-full.svg` (site) : position puis tracé. */
const LETTERS: [x: number, path: string][] = [
  [560.0, 'M555 0H957V508L1496 1490H1023L822 1072C800 1025 778 978 758 930C736 978 714 1025 690 1072L476 1490H0L555 508Z'],
  [724.6, 'M622 -24C966 -24 1198 190 1198 528C1198 865 966 1080 622 1080C279 1080 46 865 46 528C46 189 279 -24 622 -24ZM622 288C527 288 450 369 450 528C450 687 527 768 622 768C717 768 794 687 794 528C794 369 717 288 622 288Z'],
  [859.9, 'M20 1056L330 0H742L868 560L994 0H1406L1716 1056H1318L1190 440L1058 1056H678L546 440L418 1056Z'],
  [1058.5, 'M832 1056H614V1080C614 1157 643 1186 722 1186H832V1490H612C336 1490 214 1386 214 1150V1056H20V752H214V0H614V752H832Z'],
  [1152.9, 'M607 -24C885 -24 1109 129 1148 345H794C772 288 708 254 623 254C507 254 437 320 434 432H1152V539C1152 856 923 1080 599 1080C275 1080 46 851 46 528C46 205 278 -24 607 -24ZM437 656C451 743 513 794 610 794C707 794 769 743 783 656Z'],
  [1283.6, 'M486 560C486 682 539 742 633 742C727 742 780 682 780 576V0H1180V666C1180 920 1059 1080 824 1080C658 1080 551 1001 481 880V1056H86V0H486Z'],
  [1422.3, 'M610 -24C928 -24 1150 168 1150 442H768C761 346 703 286 618 286C513 286 450 377 450 528C450 680 512 770 618 770C703 770 761 712 768 618H1150C1140 892 920 1080 610 1080C272 1080 46 858 46 528C46 197 271 -24 610 -24Z'],
  [1552.9, 'M607 -24C885 -24 1109 129 1148 345H794C772 288 708 254 623 254C507 254 437 320 434 432H1152V539C1152 856 923 1080 599 1080C275 1080 46 851 46 528C46 205 278 -24 607 -24ZM437 656C451 743 513 794 610 794C707 794 769 743 783 656Z'],
  [1683.6, 'M86 0H486V506C486 647 565 736 690 736H836V1056H736C591 1056 514 1006 476 864H474V1056H86Z'],
];
const FULL_WIDTH = 1825;

export function Logo({ size = 48, withName = false, color = colors.primaryDark }: LogoProps) {
  const width = withName ? FULL_WIDTH : 512;
  return (
    <Svg width={(size * width) / 512} height={size} viewBox={`0 0 ${width} 512`} accessibilityLabel="Yowfencer">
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
      {withName
        ? LETTERS.map(([x, path]) => (
            <Path key={x} d={path} fill={color} transform={`translate(${x} 370) scale(0.1123 -0.1123)`} />
          ))
        : null}
    </Svg>
  );
}
