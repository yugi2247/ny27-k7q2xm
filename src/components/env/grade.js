import { Effect } from 'postprocessing'
import { Uniform, Color } from 'three'

// One colour grade for the whole story: split toning (cool blue-teal shadows, warm gold highlights) plus a gentle saturation lift.
// It runs on linear HDR values before tone mapping, so bloom, emissive lights and the grade never fight each other.
export class GradeEffect extends Effect {
  constructor({ shadow = '#2a4fa8', high = '#ffc98a', sat = 1.08, amount = 0.14 } = {}) {
    super('GradeEffect', /* glsl */ `
      uniform vec3 uShadow; uniform vec3 uHigh; uniform float uSat; uniform float uAmount;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, uSat);
        c += uShadow * (1.0 - smoothstep(0.0, 0.35, l)) * uAmount;
        c += uHigh * smoothstep(0.5, 2.0, l) * uAmount * 1.4;
        outputColor = vec4(max(c, 0.0), inputColor.a);
      }`, {
      uniforms: new Map([
        ['uShadow', new Uniform(new Color(shadow))], ['uHigh', new Uniform(new Color(high))],
        ['uSat', new Uniform(sat)], ['uAmount', new Uniform(amount)],
      ]),
    })
  }
}
