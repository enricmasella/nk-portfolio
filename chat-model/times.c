/* The product of matrices of js/ask-model.js, the one thing there that has to be fast. The result goes in that file, as text (KERNEL):
     clang --target=wasm32 -O3 -msimd128 -nostdlib -Wl,--no-entry -Wl,--import-memory -Wl,--strip-all -o times.wasm times.c && base64 -w0 times.wasm

   x: t rows of a numbers (a is a multiple of 16). W: b rows of a 8-bit numbers, each row with its size. y: t rows of b numbers, x times W plus bias.
   q: room for t rows of a 16-bit numbers. x is rounded to 12 bits, so that the sum of a row fits in 32 bits up to a = 4096. */
#include <wasm_simd128.h>
#define sum(v) (wasm_i32x4_extract_lane(v, 0) + wasm_i32x4_extract_lane(v, 1) + wasm_i32x4_extract_lane(v, 2) + wasm_i32x4_extract_lane(v, 3))

__attribute__((export_name("times")))
void times(const float *x, int t, const signed char *W, const float *size, const float *bias, int a, int b, float *y, short *q, float *back) {
  for (int i = 0; i < t; i++) {
    const float *r = x + i * a;
    v128_t m = wasm_f32x4_splat(1e-9f);
    for (int k = 0; k < a; k += 4) m = wasm_f32x4_max(m, wasm_f32x4_abs(wasm_v128_load(r + k)));
    m = wasm_f32x4_max(m, wasm_i32x4_shuffle(m, m, 2, 3, 0, 1));
    m = wasm_f32x4_max(m, wasm_i32x4_shuffle(m, m, 1, 0, 3, 2));
    float top = wasm_f32x4_extract_lane(m, 0);
    v128_t s = wasm_f32x4_splat(4095.0f / top);
    back[i] = top / 4095.0f;
    for (int k = 0; k < a; k += 8)
      wasm_v128_store(q + i * a + k, wasm_i16x8_narrow_i32x4(
        wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_nearest(wasm_f32x4_mul(wasm_v128_load(r + k), s))),
        wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_nearest(wasm_f32x4_mul(wasm_v128_load(r + k + 4), s)))));
  }
  for (int j = 0; j < b; j++, W += a) {
    int i = 0;
    for (; i + 4 <= t; i += 4) {   /* four rows of x at a time: each number of W is read once for the four */
      const short *p0 = q + i * a, *p1 = p0 + a, *p2 = p1 + a, *p3 = p2 + a;
      v128_t s0 = wasm_i32x4_splat(0), s1 = s0, s2 = s0, s3 = s0;
      for (int k = 0; k < a; k += 8) {
        v128_t w = wasm_i16x8_load8x8(W + k);
        s0 = wasm_i32x4_add(s0, wasm_i32x4_dot_i16x8(w, wasm_v128_load(p0 + k)));
        s1 = wasm_i32x4_add(s1, wasm_i32x4_dot_i16x8(w, wasm_v128_load(p1 + k)));
        s2 = wasm_i32x4_add(s2, wasm_i32x4_dot_i16x8(w, wasm_v128_load(p2 + k)));
        s3 = wasm_i32x4_add(s3, wasm_i32x4_dot_i16x8(w, wasm_v128_load(p3 + k)));
      }
      y[i * b + j] = sum(s0) * back[i] * size[j] + bias[j];
      y[(i + 1) * b + j] = sum(s1) * back[i + 1] * size[j] + bias[j];
      y[(i + 2) * b + j] = sum(s2) * back[i + 2] * size[j] + bias[j];
      y[(i + 3) * b + j] = sum(s3) * back[i + 3] * size[j] + bias[j];
    }
    for (; i < t; i++) {
      const short *p = q + i * a;
      v128_t s = wasm_i32x4_splat(0);
      for (int k = 0; k < a; k += 8) s = wasm_i32x4_add(s, wasm_i32x4_dot_i16x8(wasm_i16x8_load8x8(W + k), wasm_v128_load(p + k)));
      y[i * b + j] = sum(s) * back[i] * size[j] + bias[j];
    }
  }
}
