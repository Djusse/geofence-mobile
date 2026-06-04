import { useCallback, useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import type { SensorPermissionType } from '@/utils/permissions';
import {
  getAllPermissionStatuses,
  type PermissionCheckStatus,
} from '@/utils/permissionChecks';

export function usePermissionStatuses() {
  const [statuses, setStatuses] = useState<
    Record<SensorPermissionType, PermissionCheckStatus> | null
  >(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const next = await getAllPermissionStatuses();
      setStatuses(next);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        void refresh();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppState);
    return () => subscription.remove();
  }, [refresh]);

  return { statuses, refresh, isRefreshing };
}

export default usePermissionStatuses;
