import { Color, isAndroid } from '@nativescript/core';
import type { NativeScriptRouterProviderProps } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { getLibrary, type Library } from '../data/libraries';
import { runSaveAction } from '../saveAction';
import { shareLibrary } from '../share';
import { useChrome } from './appearance';
import { drawPathIcon, GEAR_PATH, PLUS_PATH } from './icons';

type Router = Parameters<NonNullable<NativeScriptRouterProviderProps['actionBar']>>[0]['router'];

interface Action {
  /** The action's title, which iOS shows and Android uses when there's no icon. */
  text: string;
  /** An SF Symbol on iOS, or an AppCompat drawable on Android. */
  icon?: string;
  /** A Material path drawn on Android, for the icons AppCompat doesn't ship. */
  path?: string;
  onTap: () => void;
}

/**
 * Every page's native header: a library's page has Share, Tools has New tool, About has Settings, and the pages
 * opened over the tabs — Settings, the trash and the tool form — have the way back, the form with Save beside it.
 * iOS colors the header itself in light and dark; Android's takes its colors, and its icons are AppCompat's.
 */
export const header: NonNullable<NativeScriptRouterProviderProps['actionBar']> = ({ router, context }) => {
  const { libraryId } = context.params as { libraryId?: string };
  const library = libraryId ? getLibrary(libraryId) : undefined;
  if (library) {
    return (
      <PageHeader
        router={router}
        title={library.name}
        back
        action={{ text: 'Share', icon: isAndroid ? 'res://abc_ic_menu_share_mtrl_alpha' : 'sys://square.and.arrow.up', onTap: () => shareLibrary(library) }}
      />
    );
  }
  const path = router.state.location.pathname;
  if (path === '/tools/trash') return <PageHeader router={router} title="Trash" back />;
  // The tool form has two shapes: a new tool, and a tool opened for editing.
  if (path.startsWith('/tools/')) {
    return <PageHeader router={router} title={path === '/tools/new' ? 'New tool' : 'Edit tool'} back action={{ text: 'Save', onTap: () => runSaveAction() }} />;
  }
  switch (path) {
    case '/about':
      return (
        <PageHeader
          router={router}
          title="About"
          action={{ text: 'Settings', icon: isAndroid ? undefined : 'sys://gearshape', path: GEAR_PATH, onTap: () => router.navigate({ to: '/settings' }) }}
        />
      );
    case '/settings':
      return <PageHeader router={router} title="Settings" back />;
    case '/tools':
      return (
        <PageHeader
          router={router}
          title="Tools"
          action={{ text: 'New tool', icon: isAndroid ? undefined : 'sys://plus', path: PLUS_PATH, onTap: () => router.navigate({ to: '/tools/new' }) }}
        />
      );
    default:
      return undefined;
  }
};

function PageHeader({ title, router, back, action }: { title: string; router: Router; back?: boolean; action?: Action }) {
  const chrome = useChrome();
  const bar = useRef<any>(null);
  const paint = () => {
    if (!isAndroid) {
      labelTint(bar.current);
      return;
    }
    tintIcons(bar.current, chrome.text);
    if (action?.path) actionIcon(bar.current, action.path, chrome.text);
  };
  useEffect(paint, [chrome, action?.path]);
  useEffect(() => {
    // The header resets its bar's tint each time its page is shown.
    const page = bar.current?.page;
    page?.on('navigatedTo', paint);
    return () => page?.off('navigatedTo', paint);
  }, []);
  return (
    <actionbar ref={bar} title={title} color={isAndroid ? chrome.text : undefined} backgroundColor={isAndroid ? chrome.background : undefined} onLoaded={paint}>
      {!!back && <navigationbutton text="" icon={isAndroid ? 'res://abc_ic_ab_back_material' : undefined} onTap={() => router.history.back()} />}
      {!!action && <actionitem text={action.text} icon={action.icon} onTap={action.onTap} {...{ 'ios.position': 'right', 'android.position': 'actionBar' }} />}
    </actionbar>
  );
}

/** Share in the label color, like the back button, rather than the system blue; the label color follows light and dark itself. */
function labelTint(actionBar: any) {
  const navBar = actionBar?.page?.frame?.ios?.controller?.navigationBar as UINavigationBar | undefined;
  if (navBar) navBar.tintColor = UIColor.labelColor;
}

/** AppCompat tints its icons from the app's light theme, so they're tinted to the title's color here. */
function tintIcons(actionBar: any, color: string) {
  const toolbar = actionBar?.nativeViewProtected as androidx.appcompat.widget.Toolbar | undefined;
  if (!toolbar) return;
  const tint = new Color(color).android;
  toolbar.getNavigationIcon()?.mutate().setTint(tint);
  const menu = toolbar.getMenu();
  for (let i = 0; i < menu.size(); i++) menu.getItem(i).getIcon()?.mutate().setTint(tint);
}

/** A drawn action icon: AppCompat ships no gear or plus, and a menu item only knows resource ids. */
function actionIcon(actionBar: any, path: string, color: string) {
  const toolbar = actionBar?.nativeViewProtected as androidx.appcompat.widget.Toolbar | undefined;
  const menu = toolbar?.getMenu();
  if (!menu || menu.size() === 0) return;
  const item = menu.getItem(menu.size() - 1);
  item.setIcon(drawPathIcon(path, color));
  item.setShowAsAction(android.view.MenuItem.SHOW_AS_ACTION_ALWAYS);
}
