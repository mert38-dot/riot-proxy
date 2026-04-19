export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-Riot-Token, Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { url, apikey } = req.query;
  if (!url) return res.status(400).json({ error: 'url param required' });

  let targetUrl;
  try {
    targetUrl = decodeURIComponent(url);
    const parsed = new URL(targetUrl);
    const hostname = parsed.hostname;

    // Allowed: Riot API (needs key), DDragon (no key), op.gg (no key, for HTML scraping)
    const riotDomains = ['riotgames.com', 'ddragon.leagueoflegends.com'];
    const opggDomains = ['op.gg', 'www.op.gg'];
    const isRiot = riotDomains.some(d => hostname.endsWith(d));
    const isOpgg = opggDomains.some(d => hostname === d || hostname.endsWith('.' + d));

    if (!isRiot && !isOpgg) {
      return res.status(403).json({ error: 'Domain not allowed' });
    }

    // For Riot, need API key
    if (isRiot && hostname.includes('api.riotgames.com')) {
      const apiKey = req.headers['x-riot-token'] || apikey || '';
      if (!apiKey || !apiKey.startsWith('RGAPI-')) {
        return res.status(401).json({ error: 'Valid API key required (RGAPI-...)' });
      }
      const response = await fetch(targetUrl, {
        headers: { 'X-Riot-Token': apiKey, 'Accept': 'application/json' }
      });
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    // For op.gg / ddragon, fetch as text
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/json,*/*'
      }
    });
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      return res.status(response.status).json(data);
    }
    const text = await response.text();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(response.status).send(text);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
