import { Application, Utils, isAndroid, isIOS } from '@nativescript/core';

/**
 * A list of choices in the platform's own menu, opened at the view that asked for it: Android's ListPopupWindow,
 * the list a spinner or a toolbar's overflow menu opens, with the platform's radio buttons. Registered by the
 * native entry through app/dialogs.ts.
 */
export function showChoiceDialog(title: string, choices: string[], selected: number, pick: (index: number) => void, anchor?: unknown) {
  if (isAndroid) showAndroid(choices, selected, pick, anchor as android.view.View | undefined);
  else if (isIOS) showIOS(title, choices, pick, anchor as UIView | undefined);
}

function showAndroid(choices: string[], selected: number, pick: (index: number) => void, anchor?: android.view.View) {
  const activity = Utils.android.getCurrentActivity() ?? Application.android.foregroundActivity;
  if (!activity) return;
  // Material 3's theme, as the tab bar uses, so the menu's colors follow the app's light and dark.
  const theme = activity.getResources().getIdentifier('Theme.Material3.DayNight', 'style', activity.getPackageName());
  const context = theme ? new android.view.ContextThemeWrapper(activity, theme) : activity;
  const list = new android.widget.ListPopupWindow(context);
  const items = Array.create('java.lang.String', choices.length);
  choices.forEach((choice, i) => (items[i] = choice));
  // simple_list_item_single_choice is the platform's row with a radio button.
  list.setAdapter(new android.widget.ArrayAdapter(context, android.R.layout.simple_list_item_single_choice, items));
  list.setAnchorView(anchor ?? activity.getWindow().getDecorView());
  // Opened against the right edge of the field, next to the value it holds.
  list.setDropDownGravity(android.view.Gravity.END);
  list.setWidth(Math.round(Utils.layout.toDevicePixels(200)));
  list.setModal(true);
  list.setOnItemClickListener(
    new android.widget.AdapterView.OnItemClickListener({
      onItemClick(parent: any, view: any, position: number, id: number) {
        list.dismiss();
        pick(position);
      },
    }),
  );
  list.show();
  const listView = list.getListView();
  if (listView) {
    listView.setChoiceMode(android.widget.ListView.CHOICE_MODE_SINGLE);
    listView.setItemChecked(selected, true);
  }
}

function showIOS(title: string, choices: string[], pick: (index: number) => void, anchor?: UIView) {
  const sheet = UIAlertController.alertControllerWithTitleMessagePreferredStyle(title, null, UIAlertControllerStyle.ActionSheet);
  choices.forEach((choice, index) => {
    sheet.addAction(UIAlertAction.actionWithTitleStyleHandler(choice, UIAlertActionStyle.Default, () => pick(index)));
  });
  sheet.addAction(UIAlertAction.actionWithTitleStyleHandler('Cancel', UIAlertActionStyle.Cancel, null));
  const presenter = Utils.ios.getRootViewController();
  if (!presenter) return;
  // Anchored to the field where the screen is wide enough for a popover; a phone shows it as a sheet.
  const popover = sheet.popoverPresentationController;
  if (popover) {
    popover.sourceView = anchor ?? presenter.view;
    popover.sourceRect = CGRectMake(0, 0, popover.sourceView.bounds.size.width, popover.sourceView.bounds.size.height);
  }
  presenter.presentViewControllerAnimatedCompletion(sheet, true, null);
}

/** Asks before an action that can't be taken back so easily: the platform's own dialog, with Cancel beside it. */
export function confirmNative(title: string, message: string, confirmLabel: string, onConfirm: () => void) {
  if (isAndroid) {
    const activity = Utils.android.getCurrentActivity() ?? Application.android.foregroundActivity;
    if (!activity) return;
    new android.app.AlertDialog.Builder(activity)
      .setTitle(title)
      .setMessage(message)
      .setPositiveButton(
        confirmLabel,
        new android.content.DialogInterface.OnClickListener({
          onClick: () => onConfirm(),
        }),
      )
      .setNegativeButton('Cancel', null)
      .show();
    return;
  }
  if (isIOS) {
    const alert = UIAlertController.alertControllerWithTitleMessagePreferredStyle(title, message, UIAlertControllerStyle.Alert);
    alert.addAction(UIAlertAction.actionWithTitleStyleHandler('Cancel', UIAlertActionStyle.Cancel, null));
    alert.addAction(UIAlertAction.actionWithTitleStyleHandler(confirmLabel, UIAlertActionStyle.Destructive, () => onConfirm()));
    Utils.ios.getRootViewController()?.presentViewControllerAnimatedCompletion(alert, true, null);
  }
}
