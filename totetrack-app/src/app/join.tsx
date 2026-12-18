import { Redirect } from 'expo-router';

// totetrack://join?code=… (the "Open in ToteTrack" button on the invite web page). HouseholdLinkHandler
// asks to join; the screen underneath is just My Totes.
export default function JoinLink() {
  return <Redirect href="/" />;
}
