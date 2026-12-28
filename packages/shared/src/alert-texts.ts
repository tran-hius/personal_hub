import type { AlertKind } from './contracts/security.ts';

type AlertText = { title: string; advice: string };

/** Lời giải thích của từng loại thông báo. Dùng chung cho trang quản trị và email. */
export const ALERT_TEXTS: Record<AlertKind, AlertText> = {
  session_reuse: {
    title: 'An old sign-in was used again',
    advice:
      'This can happen once after a dropped connection. If it comes back, or you notice anything odd, someone may have copied your session: sign out your other devices in Activity, then change your password.',
  },
  password_guessing: {
    title: 'Someone is trying many passwords',
    advice:
      'New devices are paused for up to an hour. Devices you have used before still work, so there is nothing you need to do.',
  },
  new_device: {
    title: 'Signed in from a new device',
    advice: "If this wasn't you, sign out your other devices in Activity and change your password.",
  },
  wrong_codes: {
    title: 'Someone knows your password',
    advice:
      "They entered the right password but the wrong code several times, so they didn't get in. If this wasn't you, change your password now.",
  },
  password_changed: {
    title: 'Your password was changed',
    advice:
      "Other devices were signed out. If this wasn't you, reset the password from the computer that has the project.",
  },
  two_factor_off: {
    title: 'Two-step sign-in was turned off',
    advice:
      "Only your password protects the site now. If this wasn't you, change it and turn two-step sign-in back on.",
  },
  failed_logins: {
    title: 'Several wrong passwords',
    advice:
      "If you weren't mistyping your password, someone is guessing it. They are being slowed down.",
  },
  unknown_address: {
    title: "The server can't tell visitors apart",
    advice:
      'Limits now count everyone together. The hosting setup may have changed and needs a look.',
  },
  blocked_calls: {
    title: 'Many requests were blocked',
    advice:
      'Someone is calling the server too fast. They are being blocked. Keep an eye on it if it continues.',
  },
  ceiling_reached: {
    title: 'The limit for all visitors was reached',
    advice: 'View counting is paused for a moment. Readers can still open every post.',
  },
  admin_probing: {
    title: 'Someone is knocking on the admin area',
    advice: 'Usually an automated scanner. It was refused every time.',
  },
  server_errors: {
    title: 'The server keeps failing',
    advice: 'Some admin actions may not work. Note the time so the logs can be checked.',
  },
  memory_high: {
    title: 'The server is low on memory',
    advice: 'It may restart by itself. Save your work before doing anything heavy.',
  },
  cleanup_failed: {
    title: "Trash cleanup didn't finish",
    advice: 'It runs again within an hour. Check Trash if this keeps coming back.',
  },
  site_build_failed: {
    title: "The public site couldn't be updated",
    advice: 'Open Overview and ask for a new build under Public site.',
  },
  test: { title: 'Test alert', advice: 'Alerts are working. You can mark this as read.' },
};
