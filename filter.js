// SPDX-License-Identifier: GPL-3.0-only

import GObject from 'gi://GObject';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {createEffect} from './shader.js';

export class DisplayFilter {
    constructor(settings) {
        this._settings = settings;
        this._colorKeys = settings.settings_schema.list_keys();
        this._shader = createEffect();

        this._settingsChangedId = settings.connect('changed', (_settings, key) => {
            this._setUniform(key);
            this._syncFilterState();
        });
        this._screenshotVisibilityId = Main.screenshotUI.connect('notify::visible',
            () => this._syncFilterState());

        for (const key of this._colorKeys)
            this._setUniform(key);
        this._syncFilterState();
        Main.uiGroup.add_effect(this._shader);
    }

    destroy() {
        Main.screenshotUI.disconnect(this._screenshotVisibilityId);
        this._settings.disconnect(this._settingsChangedId);
        Main.uiGroup.remove_effect(this._shader);
        this._shader = null;
        this._settings = null;
    }

    _setUniform(key) {
        const uniform = new GObject.Value();
        uniform.init(GObject.TYPE_FLOAT);
        uniform.set_float(this._settings.get_double(key));
        this._shader.set_uniform_value(key, uniform);
    }

    _syncFilterState() {
        const hasAdjustments = this._colorKeys.some(key =>
            this._settings.get_double(key) !== this._settings.get_default_value(key).get_double());
        this._shader.set_enabled(hasAdjustments && !Main.screenshotUI.visible);
    }
}
