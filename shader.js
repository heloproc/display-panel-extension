// SPDX-License-Identifier: GPL-3.0-only
// Based on Display Manager by heloproc. Modified 2026-12-22.

import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import GObject from 'gi://GObject';

const COLOR_FUNCTIONS = `
uniform float brightness;
uniform float contrast;
uniform float saturation;
uniform float hue;
uniform float temperature;

vec3 rotateHue(vec3 rgb, float turns) {
    float lightest = max(rgb.r, max(rgb.g, rgb.b));
    float darkest = min(rgb.r, min(rgb.g, rgb.b));
    float chroma = lightest - darkest;
    if (chroma == 0.0)
        return rgb;

    // One turn spans six sectors, with red, green and blue at 0, 2 and 4.
    float sector;
    if (lightest == rgb.r)
        sector = (rgb.g - rgb.b) / chroma;
    else if (lightest == rgb.g)
        sector = (rgb.b - rgb.r) / chroma + 2.0;
    else
        sector = (rgb.r - rgb.g) / chroma + 4.0;

    float angle = sector / 6.0 + turns;
    vec3 channelOffsets = vec3(0.0, 2.0 / 3.0, 1.0 / 3.0);
    vec3 channelPhase = fract(angle + channelOffsets);
    vec3 weights = clamp(abs(channelPhase * 6.0 - 3.0) - 1.0, 0.0, 1.0);
    return darkest + chroma * weights;
}

vec4 adjustDisplayColor(vec4 color) {
    if (color.a == 0.0)
        return color;

    // Cogl stores premultiplied colors. Apply the offset before restoring alpha.
    vec3 rgb = color.rgb / color.a;
    rgb = (rgb + brightness) * contrast;
    float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
    rgb = mix(vec3(luma), rgb, saturation);
    rgb.r *= 1.0 + temperature;
    rgb.b *= 1.0 - temperature;

    if (abs(hue) > 0.001)
        rgb = rotateHue(rgb, hue);

    return vec4(clamp(rgb, 0.0, 1.0) * color.a, color.a);
}
`;

// Mutter 51 replaced set_shader_source() with Cogl snippets.
let DisplayPanelEffect;
if ('new_with_snippet' in Clutter.ShaderEffect) {
    DisplayPanelEffect = GObject.registerClass(
        class DisplayPanelEffect extends Clutter.ShaderEffect {
            vfunc_get_static_snippet() {
                return Cogl.Snippet.new(Cogl.SnippetHook.FRAGMENT, COLOR_FUNCTIONS,
                    'cogl_color_out = adjustDisplayColor(cogl_color_out);');
            }

            vfunc_paint(node, paintContext, flags) {
                // A clipped layer can leave stale pixels behind a moving pointer.
                super.vfunc_paint(node, paintContext,
                    flags | Clutter.EffectPaintFlags.ACTOR_DIRTY);
            }
        });
}

export function createEffect() {
    if (DisplayPanelEffect)
        return new DisplayPanelEffect();

    const effect = new Clutter.ShaderEffect();
    effect.set_shader_source(`
        uniform sampler2D tex;
        ${COLOR_FUNCTIONS}
        void main() {
            vec4 pixel = texture2D(tex, cogl_tex_coord_in[0].st);
            cogl_color_out = adjustDisplayColor(pixel) * cogl_color_in;
        }
    `);
    return effect;
}
