import { Redirect, type Href } from 'expo-router';

import { useAppBootstrap } from '@/hooks/useAppBootstrap';
import { useAppStore } from '@/store/appStore';

export default function Index() {
  const ready = useAppBootstrap();
  const isConfigured = useAppStore((state) => state.isConfigured);

  if (!ready) {
    return null;
  }

  if (isConfigured) {
    return <Redirect href={'/(tabs)/dashboard' as Href} />;
  }

  return <Redirect href={'/onboarding' as Href} />;
}
