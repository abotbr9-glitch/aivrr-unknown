import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider, useStore } from './store';
import { colors } from './theme';
import type { Route } from './types';
import { LoginScreen, OnboardingScreen, RegisterScreen, ResetPasswordScreen, SplashScreen } from './screens/AuthScreens';
import { CaseDetailScreen, ChapterDetailScreen, DiscoverScreen, HomeScreen } from './screens/HomeScreens';
import { AudioPlayerScreen, DocumentViewerScreen, EvidenceListScreen, HintsScreen, ImageViewerScreen, PuzzleScreen, VideoPlayerScreen } from './screens/EvidenceScreens';
import { BoardScreen } from './screens/BoardScreen';
import { CommentsScreen, CreateTeamScreen, DirectMessagesScreen, TeamChatScreen, TeamDetailScreen, TeamsScreen, TheoriesScreen, TheoryDetailScreen } from './screens/CommunityScreens';
import { AchievementsScreen, CaseEndScreen, EmptyStateScreen, ErrorStateScreen, FinalRevealScreen, LeaderboardScreen, NotificationsScreen, PremiumScreen, PrivacyScreen, ProfileScreen, PurchasesScreen, ReportScreen, SettingsScreen, StoreScreen, SupportScreen } from './screens/ProfileScreens';

const SCREENS: Record<Route, React.FC> = {
  splash: SplashScreen, onboarding: OnboardingScreen, login: LoginScreen,
  register: RegisterScreen, resetPassword: ResetPasswordScreen,
  home: HomeScreen, discover: DiscoverScreen, caseDetail: CaseDetailScreen,
  chapterDetail: ChapterDetailScreen, evidenceList: EvidenceListScreen,
  documentViewer: DocumentViewerScreen, imageViewer: ImageViewerScreen,
  audioPlayer: AudioPlayerScreen, videoPlayer: VideoPlayerScreen,
  puzzle: PuzzleScreen, hints: HintsScreen, board: BoardScreen,
  theories: TheoriesScreen, theoryDetail: TheoryDetailScreen, comments: CommentsScreen,
  teams: TeamsScreen, createTeam: CreateTeamScreen, teamDetail: TeamDetailScreen,
  teamChat: TeamChatScreen, directMessages: DirectMessagesScreen,
  profile: ProfileScreen, achievements: AchievementsScreen, leaderboard: LeaderboardScreen,
  store: StoreScreen, premium: PremiumScreen, purchases: PurchasesScreen,
  notifications: NotificationsScreen, settings: SettingsScreen, privacy: PrivacyScreen,
  support: SupportScreen, report: ReportScreen, caseEnd: CaseEndScreen,
  finalReveal: FinalRevealScreen, emptyState: EmptyStateScreen, errorState: ErrorStateScreen,
};

const TABS: { route: Route; icon: string; key: 'home' | 'discover' | 'board' | 'theories' | 'profile' }[] = [
  { route: 'home', icon: '⌂', key: 'home' },
  { route: 'discover', icon: '◎', key: 'discover' },
  { route: 'board', icon: '▦', key: 'board' },
  { route: 'theories', icon: '✎', key: 'theories' },
  { route: 'profile', icon: '◉', key: 'profile' },
];
const NO_TAB: Route[] = ['splash', 'onboarding', 'login', 'register', 'resetPassword'];

function Root() {
  const s = useStore();
  const Current = SCREENS[s.nav.route];
  const tabs = s.lang === 'ar' ? [...TABS].reverse() : TABS;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <Current />
      {!NO_TAB.includes(s.nav.route) ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row',
          backgroundColor: colors.card, borderTopColor: colors.border, borderTopWidth: 1, paddingBottom: 22, paddingTop: 8 }}>
          {tabs.map((tab) => {
            const active = s.nav.route === tab.route;
            return (
              <Pressable key={tab.route} onPress={() => s.go(tab.route)}
                style={{ flex: 1, alignItems: 'center' }} accessibilityLabel={s.t[tab.key]}>
                <Text style={{ color: active ? colors.gold : colors.muted, fontSize: 19 }}>{tab.icon}</Text>
                <Text style={{ color: active ? colors.gold : colors.muted, fontSize: 11 }}>{s.t[tab.key]}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  return <StoreProvider><Root /></StoreProvider>;
}
