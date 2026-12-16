import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Alert, Linking, Platform, Pressable, Text, View } from 'react-native';
import { Card, tap } from './ui';
import { useTheme } from '../lib/theme';

export const FEEDBACK_EMAIL = 'support@weltzcraft.com';

/** The email Send feedback opens, with the app version and iOS version filled in so we know what they're on. */
export function feedbackMailto(kind: 'idea' | 'problem', version = Constants.expoConfig?.version ?? '', os = `${Platform.OS} ${Platform.Version}`): string {
  const subject = kind === 'problem' ? 'ToteTrack problem' : 'ToteTrack idea';
  const body = `${kind === 'problem' ? 'What happened, and what were you trying to do?' : 'What would make ToteTrack better for you?'}\n\n\n\n---\nToteTrack ${version || '?'} on ${os}`;
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** "Send feedback" on the Account screen: opens an email to support, or shows the address when there's no Mail app. */
export function FeedbackCard() {
  const t = useTheme();

  const open = async (kind: 'idea' | 'problem') => {
    try {
      await Linking.openURL(feedbackMailto(kind));
    } catch {
      Alert.alert('Send feedback', `There's no email app set up on this phone. Email us at ${FEEDBACK_EMAIL} and we'll get back to you.`);
    }
  };

  const ask = () => {
    tap();
    Alert.alert('Send feedback', 'We read every message and reply by email.', [
      { text: 'Share an idea', onPress: () => open('idea') },
      { text: 'Report a problem', onPress: () => open('problem') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <Pressable onPress={ask} accessibilityRole="button" accessibilityLabel="Send feedback">
      <Card style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="chatbubble-ellipses-outline" size={22} color={t.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>Send feedback</Text>
          <Text style={{ color: t.textMuted, fontSize: 14 }}>Found a problem or have an idea? Let us know.</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
      </Card>
    </Pressable>
  );
}
