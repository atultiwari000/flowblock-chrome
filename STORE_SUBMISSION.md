# Chrome Web Store Submission Notes

## Permission Justification

- `storage`: Saves local settings, health clocks, daily stats, and debug events.
- `notifications`: Shows desktop break reminders and water reminders.
- `alarms`: Advances health clocks regularly in the background.
- `tabs`: Finds the active browser tab so reminders are shown in the right context and per-site settings can work.
- `idle`: Pauses clock counting when the user is away from the computer.
- `http://*/*`, `https://*/*`: Runs the privacy-preserving activity detector and toast UI on normal web pages.

## Privacy Summary

FlowBlock reads no page content. It detects coarse activity states like reading, typing, media, and idle without storing text, prompts, AI answers, form contents, images, or video content.

## Manual Test Checklist Before Upload

- Reload unpacked extension after every build.
- Open a normal website, keep it active, and confirm Browser time increases in the popup.
- Confirm next reminder countdowns decrease.
- Temporarily reset stats/clocks, set short test thresholds in code if needed, and verify toast plus desktop notification behavior.
- Test typing in a text field defers reminders.
- Test video playback uses extra-gentle media copy.
- Test Claude or ChatGPT generation still triggers AI-context reminders.
- Dismiss a reminder and confirm the matching popup countdown resets instead of repeating immediately.
- Confirm options save and reload correctly.
