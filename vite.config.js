import { defineConfig } from 'vite';
import { rmSync, existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
export default defineConfig({
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, assetsInlineLimit: 0, rollupOptions: { input: { main: 'index.html', interior: 'interior.html' } } },
  plugins: [{ name: 'exclude-local-sequence-lab', closeBundle() {
    // Preserve the diagnostic laboratory in source, but do not ship its unused capture set.
    const out=resolve('dist'), lab=resolve(out,'sequences');
    if (!lab.startsWith(out+sep)) throw new Error('Invalid build-only cleanup path');
    if (existsSync(lab)) rmSync(lab,{recursive:true});
    // The complete real-time tour uses model assets and posters, not the old frame streams.
    // Preserve every source frame; exclude only generated output no longer referenced by this entry.
    for(const scene of ['abertura','fachada','lobby','elevador','apto-living','apto-cozinha'])for(const profile of ['desktop','mobile']){
      const target=resolve(out,'cinema',scene,profile);
      if(!target.startsWith(out+sep))throw new Error('Invalid frame output path');
      if(existsSync(target))rmSync(target,{recursive:true});
    }
  }}],
  server: { port: 4180 },
});
