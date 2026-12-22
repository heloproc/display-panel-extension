// SPDX-License-Identifier: GPL-3.0-only

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

function createSliderRow(settings, key, title, subtitle, formatValue) {
    const schemaKey = settings.settings_schema.get_key(key);
    const [, [lower, upper]] = schemaKey.get_range().recursiveUnpack();
    const adjustment = new Gtk.Adjustment({
        lower,
        upper,
        step_increment: 0.01,
        page_increment: 0.1,
    });
    settings.bind(key, adjustment, 'value', Gio.SettingsBindFlags.DEFAULT);

    const slider = new Gtk.Scale({
        orientation: Gtk.Orientation.HORIZONTAL,
        adjustment,
        draw_value: true,
        value_pos: Gtk.PositionType.RIGHT,
        digits: 2,
        valign: Gtk.Align.CENTER,
        width_request: 246,
    });
    slider.set_format_value_func((_slider, value) => formatValue(value));
    slider.add_mark(schemaKey.get_default_value().get_double(), Gtk.PositionType.BOTTOM, null);

    const row = new Adw.ActionRow({title, subtitle});
    row.add_suffix(slider);
    row.activatable_widget = slider;
    return row;
}

function formatPercent(value) {
    return `${Math.round(value * 100)}%`;
}

export default class DisplayPanelPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();
        window.set_default_size(620, 520);
        window.search_enabled = false;
        window.add(page);

        const colorGroup = new Adw.PreferencesGroup({title: _('Color')});
        page.add(colorGroup);
        colorGroup.add(createSliderRow(settings, 'brightness', _('Brightness'),
            _('Lighten or darken the image'), formatPercent));
        colorGroup.add(createSliderRow(settings, 'contrast', _('Contrast'),
            _('Scale brightness from black'), formatPercent));
        colorGroup.add(createSliderRow(settings, 'saturation', _('Saturation'),
            _('Zero removes all color'), formatPercent));

        const balanceGroup = new Adw.PreferencesGroup({
            title: _('White Balance and Hue'),
        });
        page.add(balanceGroup);
        balanceGroup.add(createSliderRow(settings, 'temperature', _('Temperature'),
            _('Cooler to warmer'), formatPercent));
        balanceGroup.add(createSliderRow(settings, 'hue', _('Hue'),
            _('Rotate the color wheel'), value => `${Math.round(value * 360)}°`));

        const resetButton = new Gtk.Button({
            label: _('Reset All'),
            halign: Gtk.Align.END,
        });
        resetButton.connect('clicked', () => {
            for (const key of settings.settings_schema.list_keys())
                settings.reset(key);
        });

        const resetGroup = new Adw.PreferencesGroup();
        resetGroup.add(resetButton);
        page.add(resetGroup);
    }
}
