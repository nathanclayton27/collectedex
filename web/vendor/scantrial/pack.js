// One file with everything that isn't a card list: parts one after the other, described in files.json as [name, kind, length, columns]
// kind f = floats; b = 8 bits with a scale for each column (the scales come first); c = 8 bits as they are
export function unpack(buf, parts) {
  const o = {}; let p = 0; for (const [name, kind, n, cols] of parts) { if (kind === 'c') { o[name] = new Int8Array(buf, p, n); p += n; } else if (kind === 'f') { o[name] = new Float32Array(buf.slice(p, p += n * 4)); } else { const s = new Float32Array(buf.slice(p, p += cols * 4)), b = new Int8Array(buf, p, n), f = new Float32Array(n); p += n; for (let i = 0; i < n; i++) f[i] = b[i] * s[i % cols]; o[name] = f; } } return o;
}
export function parts(all, sizes) { const c = k => { const { h, m } = sizes[k], g = n => all[`${k}.${n}`]; return { h, m, A: g('A'), a: g('a'), B: g('B'), b1: g('b1'), o: g('o'), b2: g('b2'), S: g('S') }; }; return { base: { ...sizes.base, P: all.P, off: all.off, D: all.D }, corners: { coarse: c('coarse'), held: c('held'), fine: c('fine') } }; }
