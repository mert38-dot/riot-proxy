export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-Riot-Token, Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { url, apikey } = req.query;
  if (!url) return res.status(400).json({ error: 'url param required' });

  const apiKey = req.headers['x-riot-token'] || apikey || '';
  if (!apiKey || !apiKey.startsWith('RGAPI-')) {
    return res.status(401).json({ error: 'Valid API key required (RGAPI-...)' });
  }

  const allowed = ['api.riotgames.com', 'ddragon.leagueoflegends.com'];
  let targetUrl;
  try {
    targetUrl = decodeURIComponent(url);
    const parsed = new URL(targetUrl);
    if (!allowed.some(d => parsed.hostname.endsWith(d))) {
      return res.status(403).json({ error: 'Domain not allowed' });
    }
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  try {
    const response = await fetch(targetUrl, {
      headers: { 'X-Riot-Token': apiKey, 'Accept': 'application/json' }
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
