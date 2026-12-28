// Låtsasserver för test: flikar i samma webbläsare delar matcher via localStorage. Laddas bara med ?testnat i adressen.
export default async function () {
  const uid = (sessionStorage.uid ??= 'u' + Math.random().toString(36).slice(2)), lyssnare = new Set();
  const allt = () => JSON.parse(localStorage.getItem('latsas') || '{}'), hamta = (vag) => vag.split('/').reduce((o, d) => o?.[d], allt()) ?? null;
  const meddela = () => lyssnare.forEach((f) => f());
  addEventListener('storage', meddela);
  return {
    uid, nu: () => Date.now(), vakna() {}, async meddela(dag, m) { return this.skriv({ [`meddelanden/${uid}/${dag}`]: { ...m, tid: Date.now() } }); }, las: async (vag) => hamta(vag),
    async skriv(andring) {
      const a = allt();
      for (const [vag, v] of Object.entries(andring)) {
        const delar = vag.split('/'), sist = delar.pop(); let o = a;
        for (const d of delar) o = o[d] ??= {};
        if (o[sist] !== undefined && !['mina', 'signal', 'push'].includes(delar[0]) && delar[2] !== 'senast') throw new Error('PERMISSION_DENIED');
        if (v === null) delete o[sist]; else o[sist] = v;
      }
      localStorage.setItem('latsas', JSON.stringify(a)); setTimeout(meddela);
    },
    lyssnaTopp(dag, antal, cb) { return this.lyssna('topplista/' + dag, (v) => cb(Object.entries(v || {}).map(([uid, q]) => ({ uid, ...q })).sort((a, b) => a.tid - b.tid).slice(0, antal))); },
    async minTopp(dag) { const v = hamta('topplista/' + dag) || {}; return v[uid] ? { tid: v[uid].tid, plats: Object.values(v).filter((q) => q.tid < v[uid].tid).length + 1 } : null; },
    lyssna(vag, cb) { const f = () => cb(hamta(vag)); lyssnare.add(f); setTimeout(f); return () => lyssnare.delete(f); },
  };
}
