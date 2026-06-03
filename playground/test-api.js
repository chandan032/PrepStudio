async function test() {
  const fetch = (await import('node-fetch')).default;
  const ENDPOINTS = ['/', '/submissions', '/execute', '/run', '/compile', '/api/v1/run', '/api/compile'];
  for (const ep of ENDPOINTS) {
    try {
      const res = await fetch('https://code-arena.p.rapidapi.com' + ep, { headers: { 'X-RapidAPI-Key': 'something' } });
      console.log(ep, res.status);
    } catch(e) { console.log(ep, e.message); }
  }
}
test();
