import { Application, isAndroid, isIOS, Utils, type AndroidActivityBackPressedEventData } from '@nativescript/core';
import { createNativeScriptHistory, NativeScriptRouter, NativeScriptRouterProvider } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { routerOptions } from '../router';
import { header } from './header';
import { useChrome, type Chrome } from './appearance';
import { setLinkHandler } from './links';

type AppRouter = NativeScriptRouter<typeof routerOptions.routeTree>;

/** The browser's top navigation as a native tab bar: one tab per link, each with its own page stack. */
const TABS = [
  { path: '/', title: 'Libraries', symbol: 'square.stack.3d.up', icon: 'layers', role: undefined },
  { path: '/search', title: 'Search', symbol: 'magnifyingglass', icon: 'search', role: 'search' },
  { path: '/tools', title: 'Tools', symbol: 'wrench.and.screwdriver', icon: 'tools', role: undefined },
  { path: '/about', title: 'About', symbol: 'info.circle', icon: 'info', role: undefined },
] as const;

/**
 * Routes that take the whole screen, tab bar and all: they're opened over the tabs, and back returns to them.
 * The tool form has two shapes, a new tool and a tool being edited, so its pages match by prefix.
 */
function takesWholeScreen(path: string): boolean {
  return path === '/settings' || path.startsWith('/tools/');
}

interface Tab {
  router: AppRouter;
  /** How deep the stack still has to be rebuilt after an edit. */
  restoreTo: number;
}

export interface Tabs {
  selected: number;
  tabs: Tab[];
}

/** The tabs for a new version of the app, with the pages the last version had open. */
export function createTabs(previous?: Tabs): Tabs {
  const state: Tabs = { selected: previous?.selected ?? 0, tabs: [] };
  state.tabs = TABS.map(({ path }, i) => {
    const { entries, depth } = previous ? stackOf(previous.tabs[i]) : { entries: [path], depth: 0 };
    const history = createNativeScriptHistory({ initialEntries: entries, initialIndex: 0 });
    // Every tab's router answers Android's back button; only the one on screen may.
    const canGoBack = history.canGoBack;
    history.canGoBack = () => state.selected === i && canGoBack();
    return { router: new NativeScriptRouter({ ...routerOptions, history }), restoreTo: depth };
  });
  return state;
}

export function TabsApp({ state }: { state: Tabs }) {
  const chrome = useChrome();
  const [selected, setSelected] = useState(state.selected);
  const select = (index: number) => {
    state.selected = index;
    setSelected(index);
  };
  const fullScreen = useFullScreenRoute(state.tabs[selected].router);

  useEffect(() => {
    // A link to a tab's own route selects that tab, as it would in the browser's top navigation.
    return setLinkHandler((router, options) => {
      const { pathname, search } = router.buildLocation(options as never);
      const index = TABS.findIndex((tab) => tab.path === pathname);
      if (index < 0) return false;
      const target = state.tabs[index].router;
      const depth = target.history.location.state.__TSR_index;
      if (depth > 0) target.history.go(-depth);
      // The state makes this a new location even when the tab is already there, so its page starts afresh.
      target.navigate({ to: pathname, search, replace: true, state: { opened: Date.now() } } as never);
      select(index);
      return true;
    });
  }, [state]);

  useAndroidBack(state, select);
  useIOSTabBar(fullScreen);

  if (isAndroid) {
    return (
      <gridlayout rows="*, auto" backgroundColor={chrome.background} androidOverflowEdge="bottom">
        {state.tabs.map((tab, i) => (
          <TabPane key={TABS[i].path} index={i} tab={tab} active={selected === i} chrome={chrome} />
        ))}
        {/* A full screen route covers the tabs, so the bar collapses and its row takes no height. */}
        <bottomnavigation
          row={1}
          items={TABS}
          selectedIndex={selected}
          chrome={chrome}
          visibility={fullScreen ? 'collapsed' : 'visible'}
          onSelect={(event: { index: number }) => select(event.index)}
        />
      </gridlayout>
    );
  }
  return (
    <tabview
      selectedIndex={selected}
      onSelectedIndexChanged={(event: { newIndex: number }) => select(event.newIndex)}
      selectedTabTextColor={chrome.accent}
      tabTextFontSize={10}
      iosTabBarMinimizeBehavior="onScrollDown"
    >
      {state.tabs.map((tab, i) => (
        <TabPane key={TABS[i].path} index={i} tab={tab} active={selected === i} chrome={chrome} />
      ))}
    </tabview>
  );
}

/** Whether the tab on screen has opened a full screen route, so the tab bar steps aside. */
function useFullScreenRoute(router: AppRouter): boolean {
  const read = () => router.state.location.pathname;
  const [path, setPath] = useState(read);
  useEffect(() => {
    setPath(read());
    // Pushes, pops and links all end in a resolved location, whichever page reported them.
    return router.subscribe('onResolved', () => setPath(read()));
  }, [router]);
  return takesWholeScreen(path);
}

/** iOS keeps its tab bar in the tab view controller, which has to be asked separately. */
function useIOSTabBar(fullScreen: boolean) {
  useEffect(() => {
    if (!isIOS) return;
    const controller = findTabBarController(Utils.ios.getRootViewController());
    if (!controller) return;
    controller.tabBar.hidden = fullScreen;
    return () => {
      controller.tabBar.hidden = false;
    };
  }, [fullScreen]);
}

function findTabBarController(controller: UIViewController | undefined): UITabBarController | undefined {
  if (!controller) return undefined;
  if (controller instanceof UITabBarController) return controller;
  const presented = findTabBarController(controller.presentedViewController);
  if (presented) return presented;
  const children = controller.childViewControllers;
  for (let i = 0; i < children.count; i++) {
    const found = findTabBarController(children.objectAtIndex(i));
    if (found) return found;
  }
  return undefined;
}

function TabPane({ index, tab, active, chrome }: { index: number; tab: Tab; active: boolean; chrome: Chrome }) {
  const { title, symbol, role } = TABS[index];
  const pane = useRef<any>(null);
  const [restoring, setRestoring] = useState(tab.restoreTo > 0);

  // A hidden tab's Frame doesn't navigate, so each stack is rebuilt when its tab is first shown.
  useEffect(() => {
    if (!active || !restoring) return;
    let cancelled = false;
    restoreStack(tab, pane.current, () => cancelled).finally(() => !cancelled && setRestoring(false));
    return () => {
      cancelled = true;
    };
  }, [active]);

  const stack = (
    <NativeScriptRouterProvider
      router={tab.router}
      actionBar={header}
      actionBarBackgroundColor={isAndroid ? chrome.background : undefined}
      actionBarColor={isAndroid ? chrome.text : undefined}
      animated={restoring ? false : undefined}
    />
  );
  // Android's tabs stay side by side rather than in a pager, which would rebuild a tab's views on each visit.
  if (isAndroid) {
    return (
      <contentview ref={pane} visibility={active ? 'visible' : 'collapsed'}>
        {stack}
      </contentview>
    );
  }
  return (
    <tabviewitem ref={pane} title={title} iconSource={`sys://${symbol}`} role={role}>
      {stack}
    </tabviewitem>
  );
}

/** At the bottom of a tab's stack, Android's back button goes to the first tab, and from there out of the app. */
function useAndroidBack(state: Tabs, select: (index: number) => void) {
  useEffect(() => {
    if (!isAndroid) return;
    // Runs after the tabs' own routers, which set cancel when they had a page to go back to.
    const back = (event: AndroidActivityBackPressedEventData) => {
      if (event.cancel || state.selected === 0) return;
      event.cancel = true;
      select(0);
    };
    Application.android.on(Application.android.activityBackPressedEvent, back);
    return () => Application.android.off(Application.android.activityBackPressedEvent, back);
  }, [state]);
}

/**
 * The adapter shows one page per resolved history entry, so the stack is rebuilt by stepping forward through
 * the restored entries one at a time, each once the Frame has finished showing the last.
 */
async function restoreStack(tab: Tab, pane: any, cancelled: () => boolean) {
  const target = tab.restoreTo;
  for (let i = 1; i <= target && !cancelled(); i++) {
    await settled(tab.router, pane, i - 1);
    tab.router.history.forward();
  }
  await settled(tab.router, pane, target);
  if (!cancelled()) tab.restoreTo = 0;
}

function settled(router: AppRouter, pane: any, depth: number) {
  return new Promise<void>((resolve) => {
    const started = Date.now();
    const check = () => {
      const frame = pane.firstChild;
      const done = frame?.currentPage && frame.backStack.length === depth && frame.navigationQueueIsEmpty() && router.state.status === 'idle';
      if (done || Date.now() - started > 3000) resolve();
      else setTimeout(check, 16);
    };
    check();
  });
}

function stackOf({ router, restoreTo }: Tab) {
  const stack = router.history.getStackSnapshot();
  const depth = Math.max(router.history.location.state.__TSR_index, restoreTo);
  return { entries: stack.slice(0, depth + 1).map((entry) => entry.href), depth };
}
