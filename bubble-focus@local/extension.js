// SPDX-License-Identifier: GPL-3.0-or-later

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const BUBBLE_START = 0.94;   // smaller = bigger bubble
const BUBBLE_MS = 380;
const SLIDE_MS = 320;
const SWIPE_DISTANCE = 30;   // smaller = more sensitive
const COOLDOWN_MS = 500;     // stops one swipe from switching twice
const OPEN_MS = 280;         // new window zoom-in
const SWIPE_DIRECTION = -1;  // right-to-left opens the window on the right

export default class BubbleFocus extends Extension {
    enable() {
        this._dx = this._dy = 0;
        this._done = false;
        this._timeouts = new Set();
        this._sizeId = global.window_manager.connect('size-change', (wm, actor, change) => {
            if (change === Meta.SizeChange.MAXIMIZE || change === Meta.SizeChange.UNMAXIMIZE)
                this._settle(actor);
        });
        this._captureId = global.stage.connect('captured-event',
            (actor, event) => this._onEvent(event));

        // Alt+Tab keeps GNOME's window list, then the chosen window bubbles
        for (const name of ['switch-windows', 'switch-windows-backward']) {
            Main.wm.setCustomKeybindingHandler(name, Shell.ActionMode.NORMAL,
                (...args) => {
                    // With only one window there is nothing to list: just open it
                    const workspace = global.workspace_manager.get_active_workspace();
                    const windows = global.display.get_tab_list(Meta.TabList.NORMAL, workspace);
                    if (windows.length === 1) {
                        this._openOnly(windows[0]);
                        return;
                    }
                    this._altTabFrom = global.display.focus_window;
                    Main.wm._startSwitcher(...args);
                });
        }
        this._focusId = global.display.connect('notify::focus-window', () => {
            const win = global.display.focus_window;
            if (this._altTabFrom === undefined || !win || win === this._altTabFrom)
                return;
            this._altTabFrom = undefined;
            const actor = win.get_compositor_private();
            if (actor)
                this._bubble(actor);
        });

        // New windows zoom in, replacing GNOME's own open animation
        this._mapId = global.window_manager.connect('map', (wm, actor) => {
            if (actor.meta_window.window_type !== Meta.WindowType.NORMAL || Main.overview.visible)
                return;
            actor.remove_all_transitions();
            const lamp = Main.extensionManager.lookup(
                'compiz-alike-magic-lamp-effect@hermes83.github.com');
            if (lamp?.state === 1) {  // 1 = running: open with the genie effect
                actor.set_scale(1, 1);
                actor.opacity = 255;
                global.window_manager.emit('unminimize', actor);
                return;
            }
            actor.set_pivot_point(0.5, 0.5);
            actor.set_scale(0.8, 0.8);
            actor.opacity = 0;
            actor.ease({
                scale_x: 1,
                scale_y: 1,
                opacity: 255,
                duration: OPEN_MS,
                mode: Clutter.AnimationMode.EASE_OUT_CUBIC,
            });
        });

        // Super+D: really minimize each window, so the genie effect plays
        this._hidden = [];
        Main.wm.setCustomKeybindingHandler('show-desktop', Shell.ActionMode.NORMAL,
            () => this._toggleDesktop());

        // Replaces GNOME's cycler, which draws the coloured border
        for (const [name, step] of [['cycle-windows', 1], ['cycle-windows-backward', -1]]) {
            Main.wm.setCustomKeybindingHandler(name, Shell.ActionMode.NORMAL,
                () => this._switch(step, 'slide'));
        }
    }

    _toggleDesktop() {
        const workspace = global.workspace_manager.get_active_workspace();
        const windows = global.display.sort_windows_by_stacking(
            global.display.get_tab_list(Meta.TabList.NORMAL, workspace));
        const open = windows.filter(w => !w.minimized && w.can_minimize());
        if (open.length > 0) {
            this._hidden = open;
            open.forEach(w => w.minimize());
            return;
        }
        // Second press: bring back what was hidden (skip closed windows)
        const back = this._hidden.filter(w => windows.includes(w));
        back.forEach(w => w.unminimize());
        if (back.length > 0)
            Main.activateWindow(back[back.length - 1]);
        this._hidden = [];
    }

    _openOnly(win) {
        const wasMinimized = win.minimized;
        if (wasMinimized)
            win.unminimize();
        Main.activateWindow(win);
        // A reopened window already has the genie effect
        const actor = win.get_compositor_private();
        if (actor && !wasMinimized)
            this._bubble(actor);
    }

    _onEvent(event) {
        if (event.type() !== Clutter.EventType.TOUCHPAD_SWIPE ||
            event.get_touchpad_gesture_finger_count() !== 3 ||
            Main.actionMode !== Shell.ActionMode.NORMAL)
            return Clutter.EVENT_PROPAGATE;

        const phase = event.get_gesture_phase();
        if (phase === Clutter.TouchpadGesturePhase.BEGIN) {
            this._dx = this._dy = 0;
            this._done = false;
        }

        // Unaccelerated movement: slow and fast swipes count the same
        const [dx, dy] = event.get_gesture_motion_delta_unaccelerated();
        this._dx += dx;
        this._dy += dy;
        // Vertical swipes are left to GNOME (overview)
        const sideways = Math.abs(this._dx) > Math.abs(this._dy) && Math.abs(this._dx) > 8;

        // Switch once per swipe, as soon as it has gone far enough
        if (!this._done && sideways && Math.abs(this._dx) > SWIPE_DISTANCE) {
            this._done = true;
            this._switch(Math.sign(this._dx) * SWIPE_DIRECTION, 'bubble');
        }

        return sideways || this._done ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
    }

    // Gentle bounce after GNOME's own maximize/restore animation has finished
    _settle(actor) {
        const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 280, () => {
            this._timeouts.delete(id);
            if (actor.get_stage()) {
                actor.set_pivot_point(0.5, 0.5);
                actor.ease({
                    scale_x: 1.015,
                    scale_y: 1.015,
                    duration: 110,
                    mode: Clutter.AnimationMode.EASE_OUT_QUAD,
                    onComplete: () => actor.ease({
                        scale_x: 1,
                        scale_y: 1,
                        duration: 180,
                        mode: Clutter.AnimationMode.EASE_IN_OUT_QUAD,
                    }),
                });
            }
            return GLib.SOURCE_REMOVE;
        });
        this._timeouts.add(id);
    }

    _switch(step, style) {
        const now = GLib.get_monotonic_time() / 1000;
        if (style === 'bubble' && now - (this._last ?? 0) < COOLDOWN_MS)
            return;
        this._last = now;

        const workspace = global.workspace_manager.get_active_workspace();
        // Fixed order (oldest first), so left and right stay predictable
        const windows = global.display.get_tab_list(Meta.TabList.NORMAL, workspace)
            .filter(w => !w.minimized)
            .sort((a, b) => a.get_stable_sequence() - b.get_stable_sequence());
        if (windows.length < 2)
            return;

        const current = windows.indexOf(global.display.focus_window);
        const next = windows[(current + step + windows.length) % windows.length];
        const actor = next.get_compositor_private();
        if (!actor) {
            Main.activateWindow(next);
            return;
        }

        this._reset(actor);
        if (style === 'slide') {
            actor.translation_x = step * actor.width;
            Main.activateWindow(next);
            actor.ease({
                translation_x: 0,
                duration: SLIDE_MS,
                mode: Clutter.AnimationMode.EASE_OUT_CUBIC,
            });
        } else {
            Main.activateWindow(next);
            this._bubble(actor);
        }
    }

    _bubble(actor) {
        this._reset(actor);
        actor.set_pivot_point(0.5, 0.5);
        actor.set_scale(BUBBLE_START, BUBBLE_START);
        actor.ease({
            scale_x: 1,
            scale_y: 1,
            duration: BUBBLE_MS,
            mode: Clutter.AnimationMode.EASE_OUT_BACK,
        });
    }

    _reset(actor) {
        actor.remove_all_transitions();
        actor.set_scale(1, 1);
        actor.translation_x = 0;
    }

    disable() {
        global.window_manager.disconnect(this._sizeId);
        global.window_manager.disconnect(this._mapId);
        global.display.disconnect(this._focusId);
        this._altTabFrom = undefined;
        this._hidden = [];
        // Plain "minimize all" until the next login restores GNOME's own Super+D
        Main.wm.setCustomKeybindingHandler('show-desktop', Shell.ActionMode.NORMAL,
            display => display.get_tab_list(Meta.TabList.NORMAL, null)
                .forEach(w => w.minimize()));
        for (const id of this._timeouts)
            GLib.source_remove(id);
        this._timeouts.clear();
        global.stage.disconnect(this._captureId);
        this._captureId = null;
        for (const name of ['cycle-windows', 'cycle-windows-backward',
            'switch-windows', 'switch-windows-backward']) {
            Main.wm.setCustomKeybindingHandler(name, Shell.ActionMode.NORMAL,
                Main.wm._startSwitcher.bind(Main.wm));
        }
    }
}
