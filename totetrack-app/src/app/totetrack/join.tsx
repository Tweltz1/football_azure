import { Redirect } from 'expo-router';

// https://weltzcraft.com/totetrack/join?code=… opened as a universal link. HouseholdLinkHandler asks to join;
// the screen underneath is just My Totes.
export default function JoinUniversalLink() {
  return <Redirect href="/" />;
}
