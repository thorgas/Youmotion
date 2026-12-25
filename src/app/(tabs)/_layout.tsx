import * as Haptics from 'expo-haptics';
import { GlassView } from 'expo-glass-effect';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet } from 'react-native';
import assert from '@/assert';

import { APP_TYPE, NAVIGATION_EVENTS, NAVIGATION_STATES } from '@/constants';
import { navigationColors, surfaceColors } from '@/theme';
import {
  analyticsTabTitle,
  historyTabTitle,
  settingsTabTitle,
  todayTabTitle,
} from '@/localization/navigation-copy';
import { useAppNavigationActor } from '@/navigation/app-navigation.provider';
import {
  AnalyticsTabIcon,
  HistoryTabIcon,
  SettingsTabIcon,
  TodayTabIcon,
} from '@/navigation/tab-bar-icon';

const _glassEffectAvailable = Platform.OS === 'ios' && Number(Platform.Version) >= 26;
const _tabBarBackground = () => (
  _glassEffectAvailable
    ? <GlassView glassEffectStyle="regular" style={StyleSheet.absoluteFill} />
    : null
);
const _tabBarStyle = _glassEffectAvailable
  ? { backgroundColor: 'transparent', borderTopColor: 'transparent' }
  : { backgroundColor: surfaceColors.navigation };

const _provideSelectionFeedback = (selected: boolean) => {
  if (!selected) void Haptics.selectionAsync().catch(() => undefined);
};

export default function TabLayout() {
  const actor = useAppNavigationActor();
  assert(actor.getSnapshot().status !== 'stopped', 'Tab layout requires an active navigation actor.');
  assert('matches' in actor.getSnapshot(), 'Tab layout requires a matchable navigation snapshot.');
  const _todayListeners = {
    tabPress: (event: { preventDefault: () => void }) => {
      assert(actor.getSnapshot().status !== 'stopped', 'Today tab requires an active navigation actor.');
      assert('matches' in actor.getSnapshot(), 'Today tab requires a matchable navigation snapshot.');
      event.preventDefault();
      _provideSelectionFeedback(actor.getSnapshot().matches({
        [NAVIGATION_STATES.TABS]: NAVIGATION_STATES.TODAY,
      }));
      actor.send({ type: NAVIGATION_EVENTS.TODAY_OPENED });
    },
  };
  const _historyListeners = {
    tabPress: (event: { preventDefault: () => void }) => {
      assert(actor.getSnapshot().status !== 'stopped', 'History tab requires an active navigation actor.');
      assert('matches' in actor.getSnapshot(), 'History tab requires a matchable navigation snapshot.');
      event.preventDefault();
      _provideSelectionFeedback(actor.getSnapshot().matches({
        [NAVIGATION_STATES.TABS]: NAVIGATION_STATES.HISTORY,
      }));
      actor.send({ type: NAVIGATION_EVENTS.HISTORY_OPENED });
    },
  };
  const _analyticsListeners = {
    tabPress: (event: { preventDefault: () => void }) => {
      assert(actor.getSnapshot().status !== 'stopped', 'Analytics tab requires an active navigation actor.');
      assert('matches' in actor.getSnapshot(), 'Analytics tab requires a matchable navigation snapshot.');
      event.preventDefault();
      _provideSelectionFeedback(actor.getSnapshot().matches({
        [NAVIGATION_STATES.TABS]: NAVIGATION_STATES.ANALYTICS,
      }));
      actor.send({ type: NAVIGATION_EVENTS.ANALYTICS_OPENED });
    },
  };
  const _settingsListeners = {
    tabPress: (event: { preventDefault: () => void }) => {
      assert(actor.getSnapshot().status !== 'stopped', 'Settings tab requires an active navigation actor.');
      assert('matches' in actor.getSnapshot(), 'Settings tab requires a matchable navigation snapshot.');
      event.preventDefault();
      _provideSelectionFeedback(actor.getSnapshot().matches({
        [NAVIGATION_STATES.TABS]: NAVIGATION_STATES.SETTINGS,
      }));
      actor.send({ type: NAVIGATION_EVENTS.SETTINGS_OPENED });
    },
  };

  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: navigationColors.active, tabBarLabelStyle: { fontFamily: APP_TYPE.medium }, tabBarStyle: _tabBarStyle, tabBarBackground: _tabBarBackground }}>
      <Tabs.Screen name="today" listeners={_todayListeners} options={{ title: todayTabTitle(), tabBarButtonTestID: 'tab-today', tabBarIcon: TodayTabIcon }} />
      <Tabs.Screen name="history" listeners={_historyListeners} options={{ title: historyTabTitle(), tabBarButtonTestID: 'tab-history', tabBarIcon: HistoryTabIcon }} />
      <Tabs.Screen name="analytics" listeners={_analyticsListeners} options={{ title: analyticsTabTitle(), tabBarButtonTestID: 'tab-analytics', tabBarIcon: AnalyticsTabIcon }} />
      <Tabs.Screen name="settings" listeners={_settingsListeners} options={{ title: settingsTabTitle(), tabBarButtonTestID: 'tab-settings', tabBarIcon: SettingsTabIcon }} />
    </Tabs>
  );
}
