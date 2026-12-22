// SPDX-License-Identifier: GPL-3.0-only

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {DisplayFilter} from './filter.js';

const DBUS_OBJECT_PATH = '/org/gnome/Shell/Extensions/DisplayPanel';
const DBUS_INTERFACE = `
<node>
  <interface name="org.gnome.Shell.Extensions.DisplayPanel">
    <method name="SetBrightness"><arg type="d" direction="in"/></method>
    <method name="SetContrast"><arg type="d" direction="in"/></method>
    <method name="SetSaturation"><arg type="d" direction="in"/></method>
    <method name="SetHue"><arg type="d" direction="in"/></method>
    <method name="SetTemperature"><arg type="d" direction="in"/></method>
  </interface>
</node>`;

export default class DisplayPanelExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._dbusExport = Gio.DBusExportedObject.wrapJSObject(DBUS_INTERFACE, this);
        this._displayFilter = new DisplayFilter(this._settings);

        try {
            this._dbusExport.export(Gio.DBus.session, DBUS_OBJECT_PATH);
        } catch (error) {
            this.disable();
            throw error;
        }
    }

    disable() {
        if (this._dbusExport.get_connection())
            this._dbusExport.unexport();
        this._dbusExport = null;

        this._displayFilter.destroy();
        this._displayFilter = null;
        this._settings = null;
    }

    _setAdjustment(key, value) {
        const schemaKey = this._settings.settings_schema.get_key(key);
        if (!Number.isFinite(value) || !schemaKey.range_check(new GLib.Variant('d', value))) {
            throw new GLib.Error(Gio.DBusError, Gio.DBusError.INVALID_ARGS,
                `Value outside the allowed range for ${key}`);
        }

        if (!this._settings.set_double(key, value)) {
            throw new GLib.Error(Gio.DBusError, Gio.DBusError.FAILED,
                `Could not save ${key}`);
        }
    }

    SetBrightness(value) {
        this._setAdjustment('brightness', value);
    }

    SetContrast(value) {
        this._setAdjustment('contrast', value);
    }

    SetSaturation(value) {
        this._setAdjustment('saturation', value);
    }

    SetHue(value) {
        this._setAdjustment('hue', value);
    }

    SetTemperature(value) {
        this._setAdjustment('temperature', value);
    }
}
