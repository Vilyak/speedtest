class SpeedTester {
  constructor(url, runs = 10) {
    this.url = url;
    this.runs = runs;
    this.totalBytes = 0;
    this.totalMs = 0;
  }

  static bar(pct, width = 20) {
    const filled = Math.round((pct / 100) * width);
    return '#'.repeat(filled) + '-'.repeat(width - filled);
  }

  printProgress(loaded, total, mbps) {
    if (total) {
      const pct = Math.min(100, (loaded / total) * 100);
      process.stdout.write(
        `\r[${SpeedTester.bar(pct)}] ${pct.toFixed(0)}%  ${mbps.toFixed(1)} Mbps   `
      );
      return;
    }
    process.stdout.write(`\r${(loaded / 1e6).toFixed(2)} MB  ${mbps.toFixed(1)} Mbps   `);
  }

  async download() {
    const res = await fetch(this.url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const total = Number(res.headers.get('content-length')) || 0;
    let loaded = 0;
    const t0 = performance.now();

    for await (const chunk of res.body) {
      loaded += chunk.length;
      const sec = (performance.now() - t0) / 1000;
      this.printProgress(loaded, total, (loaded * 8) / sec / 1e6);
    }

    process.stdout.write('\n');
    return { bytes: loaded, ms: performance.now() - t0 };
  }

  async run() {
    for (let i = 1; i <= this.runs; i++) {
      console.log(`[${i}/${this.runs}]`);
      const { bytes, ms } = await this.download();
      this.totalBytes += bytes;
      this.totalMs += ms;
    }
    this.report();
  }

  report() {
    const avgMs = this.totalMs / this.runs;
    const mbps = (this.totalBytes * 8) / (this.totalMs / 1000) / 1e6;
    console.log(`Avg: ${avgMs.toFixed(1)} ms`);
    console.log(`Downloaded: ${(this.totalBytes / 1e6).toFixed(2)} MB`);
    console.log(`Speed: ${mbps.toFixed(2)} Mbps`);
  }
}

const url = process.argv[2];
if (!url) {
  console.error('Usage: node speedtest.js <url>');
  process.exit(1);
}

await new SpeedTester(url).run();
