// Page bootstrap. Loaded as a blocking classic script in <head> (the CSP
// forbids inline script), so [data-js] and [data-motion] are on <html> before
// the first paint.
//
// The site has one look, so there is no theme to choose. A choice kept by an
// earlier version of the site (localStorage "bo-theme") is removed here.
//
// Legacy hash routing. Visitors following old /#workspace or /#account* links
// onto the firm homepage are forwarded to /workbench#... before first paint.
//
// Motion. Every animation on the site runs only while <html> carries
// data-motion="on" (the rules are keyed on it in the stylesheets). It is on for
// everyone, because the pages tell their story by moving. Any
// [data-motion-toggle] button pauses or plays it.
// Pausing writes "off" to localStorage "bo-motion", playing removes the key.
// Other code listens for "motionchange" on document.
//
// Account label. A browser that has signed in here before (localStorage
// "bo:known", written by app/account.mjs) gets [data-known] on <html>, and the
// account button on /workbench reads Sign in instead of Sign up from the first
// paint.
//
// Shared interactions wired on every page:
//   [data-copy]          copies the code block it sits in
//   [data-close-dialog]  closes the dialog it sits in
//   [data-menu-toggle]   the mobile header's Menu button: opens and closes the
//                        navigation its aria-controls names. The stylesheet folds
//                        that navigation away only under [data-js], so without
//                        this script every link stays on screen.
//
// Counting people. Once the page has loaded and is on screen, it reports the
// name page_seen to POST /api/event, once per page load, with nothing else in
// the request: no address, no cookie, nothing from the page.
(function () {
  'use strict';

  var COPIED_MS = 2000;
  var MOTION_KEY = 'bo-motion';
  var KNOWN_KEY = 'bo:known';
  var MENU_OPEN = 'data-menu-open';
  var root = document.documentElement;

  // Forward legacy workbench/account fragments on "/" to /workbench before paint.
  if (window.location && window.location.pathname === '/') {
    var legacyHash = window.location.hash || '';
    if (legacyHash === '#workspace' || legacyHash.indexOf('#account') === 0) {
      window.location.replace('/workbench' + (window.location.search || '') + legacyHash);
      return;
    }
  }

  // Scripts run on this page. CSS reads [data-js] to lay out, from the first
  // paint, what a script will arrange later (the /mcp client tabs, the
  // phone menu), so the page does not jump.
  root.setAttribute('data-js', '');

  // Keys an earlier version of the site wrote and nothing reads any more.
  try {
    window.localStorage.removeItem('bo-theme');
    window.localStorage.removeItem('bo-bench-hidden');
  } catch (error) {
    // Storage can be blocked. There is nothing to remove then.
  }

  try {
    if (window.localStorage.getItem(KNOWN_KEY) === '1') root.setAttribute('data-known', '');
  } catch (error) {
    // Storage can be blocked. The control then reads Sign up, and the dialog still offers Sign in.
  }

  function storedMotion() {
    try {
      var value = window.localStorage.getItem(MOTION_KEY);
      return value === 'on' || value === 'off' ? value : null;
    } catch (error) {
      return null;
    }
  }

  function currentMotion() {
    return storedMotion() || 'on';
  }

  function syncMotionToggles(state) {
    var toggles = document.querySelectorAll('[data-motion-toggle]');
    for (var index = 0; index < toggles.length; index += 1) {
      var label = toggles[index].querySelector('[data-motion-label]') || toggles[index];
      label.textContent = state === 'on' ? 'Pause motion' : 'Play motion';
      toggles[index].hidden = false;
    }
  }

  function applyMotion() {
    var state = currentMotion();
    var changed = root.getAttribute('data-motion') !== state;
    root.setAttribute('data-motion', state);
    syncMotionToggles(state);
    if (changed) document.dispatchEvent(new CustomEvent('motionchange', { detail: { motion: state } }));
  }

  function toggleMotion() {
    var active = root.getAttribute('data-motion') || currentMotion();
    var next = active === 'on' ? 'off' : 'on';
    try {
      if (next === 'on') window.localStorage.removeItem(MOTION_KEY);
      else window.localStorage.setItem(MOTION_KEY, next);
    } catch (error) {
      // Storage can be blocked. The choice then lasts for this page only.
      root.setAttribute('data-motion', next);
      syncMotionToggles(next);
      document.dispatchEvent(new CustomEvent('motionchange', { detail: { motion: next } }));
      return;
    }
    applyMotion();
  }

  // Before the first paint: the attribute the stylesheets key every animation on.
  root.setAttribute('data-motion', currentMotion());

  // Each code line ends with a line feed; the last one is not part of the source.
  function sourceText(block) {
    var text = block.textContent;
    return text.charAt(text.length - 1) === '\n' ? text.slice(0, -1) : text;
  }

  function copyCode(button) {
    var figure = button.closest('.code');
    var block = figure && figure.querySelector('pre');
    if (!block || !navigator.clipboard) return;

    navigator.clipboard.writeText(sourceText(block)).then(function () {
      var label = button.querySelector('[data-copy-label]');
      var original = label ? label.textContent : '';
      button.setAttribute('data-copied', '');
      if (label) label.textContent = 'Copied';
      window.setTimeout(function () {
        button.removeAttribute('data-copied');
        if (label) label.textContent = original;
      }, COPIED_MS);
    });
  }

  // The menu a Menu button controls, or null.
  function menuOf(toggle) {
    var id = toggle.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  }

  function setMenu(toggle, open) {
    var menu = menuOf(toggle);
    if (!menu) return null;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      menu.setAttribute(MENU_OPEN, '');
      if (root.setAttribute) root.setAttribute('data-nav-open', '');
    } else {
      menu.removeAttribute(MENU_OPEN);
      if (root.removeAttribute) root.removeAttribute('data-nav-open');
    }
    // The sheet covers the page, so what is under it cannot be reached.
    var under = document.querySelectorAll('main, footer');
    for (var index = 0; index < under.length; index += 1) under[index].inert = open;
    return menu;
  }

  // The sheet is for narrow windows (base.css, 60em). One that grows past it puts the links back in the row.
  function closeMenus() {
    var toggles = document.querySelectorAll('[data-menu-toggle][aria-expanded="true"]');
    for (var index = 0; index < toggles.length; index += 1) setMenu(toggles[index], false);
  }

  // The Menu button whose open menu holds the node, or which is the node.
  function openMenuToggle(node) {
    var toggles = document.querySelectorAll('[data-menu-toggle][aria-expanded="true"]');
    for (var index = 0; index < toggles.length; index += 1) {
      var menu = menuOf(toggles[index]);
      if (toggles[index].contains(node) || (menu && menu.contains(node))) return toggles[index];
    }
    return null;
  }

  // The links come before the button in the page, so opening moves focus to
  // the first one; Tab then runs through the links and on to the header actions.
  function toggleMenu(toggle) {
    var opening = toggle.getAttribute('aria-expanded') !== 'true';
    var menu = setMenu(toggle, opening);
    var first = opening && menu && menu.querySelector('a[href]');
    if (first) first.focus();
  }

  function onClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;

    if (target.closest('[data-motion-toggle]')) toggleMotion();

    var copyButton = target.closest('[data-copy]');
    if (copyButton) copyCode(copyButton);

    var closeButton = target.closest('[data-close-dialog]');
    var dialog = closeButton && closeButton.closest('dialog');
    if (dialog) dialog.close();

    var menuToggle = target.closest('[data-menu-toggle]');
    if (menuToggle) {
      toggleMenu(menuToggle);
    } else if (target.closest('a[href]')) {
      // A link in the menu was chosen: on this page (a #section) the menu has done its job.
      var owner = openMenuToggle(target);
      if (owner) setMenu(owner, false);
    }
  }

  // Escape inside an open menu, or on its button, closes it and puts focus back on the button.
  function onKeydown(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || !event.target) return;
    var owner = openMenuToggle(event.target);
    if (!owner) return;
    setMenu(owner, false);
    owner.focus();
  }

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);
  if (typeof window.matchMedia === 'function') {
    var wide = window.matchMedia('(min-width: 60em)');
    if (wide && wide.addEventListener) wide.addEventListener('change', closeMenus);
  }

  // The motion button is parsed after this script runs, so label it once the DOM is ready.
  document.addEventListener('DOMContentLoaded', function () {
    syncMotionToggles(root.getAttribute('data-motion') || currentMotion());
  });

  // Keep other open tabs in step.
  window.addEventListener('storage', function (event) {
    if (event.key === MOTION_KEY) applyMotion();
  });

  var seenSent = false;

  function reportSeen() {
    // A page opened in a background tab, or prerendered, has not been seen yet.
    if (seenSent || document.visibilityState === 'hidden' || document.prerendering) return;
    seenSent = true;
    document.removeEventListener('visibilitychange', reportSeen);
    document.removeEventListener('prerenderingchange', reportSeen);
    try {
      window.fetch('/api/event', {
        method: 'POST',
        credentials: 'omit',
        keepalive: true,
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'page_seen' })
      }).catch(function () {});
    } catch (error) {
      // A lost count changes nothing on the page.
    }
  }

  if (typeof window.fetch === 'function' && !navigator.webdriver) {
    window.addEventListener('load', function () {
      reportSeen();
      if (seenSent) return;
      document.addEventListener('visibilitychange', reportSeen);
      document.addEventListener('prerenderingchange', reportSeen);
    });
  }
})();
