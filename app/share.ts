import type { Library } from './data/libraries';
import { platform } from './platform';

export const shareLibrary = (library: Library) => shareLink(library.name, `https://www.npmjs.com/package/${library.npm}`);

/**
 * The platform's own share sheet: UIActivityViewController on iOS and visionOS, an ACTION_SEND chooser on
 * Android, the Web Share API (or the clipboard) in a browser. Core is imported only on phones, where
 * NativeScript Preview links it.
 */
async function shareLink(title: string, url: string): Promise<'shared' | 'copied' | 'unavailable'> {
  if (platform === 'ios' || platform === 'visionos') {
    const { Utils } = await import('@nativescript/core');
    const sheet = UIActivityViewController.alloc().initWithActivityItemsApplicationActivities([`${title}\n${url}`], null);
    const presenter = Utils.ios.getVisibleViewController(Utils.ios.getRootViewController());
    // iPad and visionOS present the sheet as a popover, which needs an anchor.
    if (sheet.popoverPresentationController) {
      sheet.popoverPresentationController.sourceView = presenter.view;
      sheet.popoverPresentationController.sourceRect = CGRectMake(presenter.view.bounds.size.width / 2, presenter.view.bounds.size.height, 1, 1);
    }
    presenter.presentViewControllerAnimatedCompletion(sheet, true, () => {});
    return 'shared';
  }
  if (platform === 'android') {
    const { Utils } = await import('@nativescript/core');
    const intent = new android.content.Intent(android.content.Intent.ACTION_SEND);
    intent.setType('text/plain');
    intent.putExtra(android.content.Intent.EXTRA_SUBJECT, title);
    intent.putExtra(android.content.Intent.EXTRA_TEXT, url);
    const activity = Utils.android.getCurrentActivity();
    if (!activity) return 'unavailable';
    activity.startActivity(android.content.Intent.createChooser(intent, title));
    return 'shared';
  }
  if (navigator.share) {
    await navigator.share({ title, url }).catch(() => undefined);
    return 'shared';
  }
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(url);
    return 'copied';
  }
  return 'unavailable';
}
