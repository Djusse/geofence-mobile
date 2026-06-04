import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface SparklineChartProps {
  data: number[];
  width: number;
  height: number;
  color?: string;
  strokeWidth?: number;
}

function buildPath(
  data: number[],
  width: number,
  height: number,
  padding = 2,
): { d: string; length: number } {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;
  const stepX = innerWidth / (data.length - 1);

  const points = data.map((value, index) => ({
    x: padding + index * stepX,
    y: padding + innerHeight * (1 - (value - min) / range),
  }));

  const d = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ');

  let length = 0;
  for (let i = 1; i < points.length; i += 1) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    length += Math.sqrt(dx * dx + dy * dy);
  }

  return { d, length };
}

export function SparklineChart({
  data,
  width,
  height,
  color = colors.primary,
  strokeWidth = 2,
}: SparklineChartProps) {
  const progress = useSharedValue(0);

  const pathData = useMemo(() => {
    if (data.length < 2) {
      return null;
    }
    return buildPath(data, width, height);
  }, [data, width, height]);

  useEffect(() => {
    progress.value = 0;
    if (pathData) {
      progress.value = withTiming(1, { duration: 400 });
    }
  }, [pathData, progress]);

  const animatedProps = useAnimatedProps(() => {
    if (!pathData) {
      return { strokeDashoffset: 0 };
    }
    return {
      strokeDashoffset: pathData.length * (1 - progress.value),
    };
  });

  if (!pathData) {
    return <View style={{ width, height }} />;
  }

  return (
    <Svg width={width} height={height} testID="sparkline-chart">
      <AnimatedPath
        d={pathData.d}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathData.length}
        animatedProps={animatedProps}
      />
    </Svg>
  );
}

export default SparklineChart;
