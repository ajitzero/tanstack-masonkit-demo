// Where this copy of the app runs. NativeScript Preview defines __IOS__, __ANDROID__ and __VISIONOS__ as
// globals and a local NativeScript build replaces them at compile time; a browser defines none of them.
declare const __IOS__: boolean | undefined;
declare const __ANDROID__: boolean | undefined;
declare const __VISIONOS__: boolean | undefined;

export type Platform = 'ios' | 'android' | 'visionos' | 'web';

export const platform: Platform =
  typeof __VISIONOS__ !== 'undefined' && __VISIONOS__
    ? 'visionos'
    : typeof __IOS__ !== 'undefined' && __IOS__
      ? 'ios'
      : typeof __ANDROID__ !== 'undefined' && __ANDROID__
        ? 'android'
        : 'web';

export const isNative = platform !== 'web';

export const platformName: string = { ios: 'iOS', android: 'Android', visionos: 'visionOS', web: 'Web' }[platform];

/** What the device says about itself, read straight from UIKit, the Android SDK or the browser. */
export function describeDevice(): string {
  if (platform === 'ios' || platform === 'visionos') {
    const device = UIDevice.currentDevice;
    return `${device.model} · ${device.systemName} ${device.systemVersion}`;
  }
  if (platform === 'android') {
    return `${android.os.Build.MANUFACTURER} ${android.os.Build.MODEL} · Android ${android.os.Build.VERSION.RELEASE}`;
  }
  const agent = navigator.userAgent;
  const browser = /Edg\//.test(agent) ? 'Edge' : /Chrome\//.test(agent) ? 'Chrome' : /Firefox\//.test(agent) ? 'Firefox' : /Safari\//.test(agent) ? 'Safari' : 'A browser';
  const os = /Mac OS X/.test(agent) ? 'macOS' : /Windows/.test(agent) ? 'Windows' : /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Linux/.test(agent) ? 'Linux' : '';
  return os ? `${browser} · ${os}` : browser;
}
