async function search() {
  const res = await fetch('https://rapidapi.com/search/Code%20Arena');
  const text = await res.text();
  const matches = text.match(/href="\/[^"]+"/g);
  if (matches) {
    const apis = matches.filter(m => m.includes('/api/')).map(m => m.replace('href="', '').replace('"', ''));
    console.log(apis.slice(0, 10));
  }
}
search();
