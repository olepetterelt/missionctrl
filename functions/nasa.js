// NASA Science publishes the same daily feature even when the JSON API is
// unreachable. Extract text and NASA-hosted image links only, never page HTML.
function plain(value){
  return (value||'').replace(/<[^>]*>/g,' ').replace(/&(?:amp|quot|apos|nbsp|lt|gt|#\d+|#x[0-9a-f]+);/gi,s=>{
    const entity=s.slice(1,-1);
    if(entity[0]!=='#')return {amp:'&',quot:'"',apos:"'",nbsp:' ',lt:'<',gt:'>'}[entity]||s;
    const n=Number(entity.slice(1).replace(/^x/i,'0x'));
    return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';
  }).replace(/\s+/g,' ').trim();
}

export function dailyFeature(html){
  const start=html.indexOf('class="media-detail-hero__media ');
  if(start<0)return null;
  const body=html.slice(start,start+35000).split('</table>')[0];
  const title=plain(body.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1]);
  const article=plain(body.split(/<h2\b/i)[0].match(/href="(https:\/\/science\.nasa\.gov\/image-article\/apod-[^"]+)"/i)?.[1]);
  const url=plain(body.match(/<img\b[^>]*\bsrc="(https:\/\/(?:assets\.)?science\.nasa\.gov\/[^"]+)"/i)?.[1]);
  const alt=plain(body.match(/<img\b[^>]*\balt="([^"]*)"/i)?.[1]);
  const explanation=plain(body.match(/<p[^>]*media-detail-hero__description[^>]*>([\s\S]*?)<\/p>/i)?.[1]).replace(/^Explanation:\s*/i,'');
  let credit,stamp;
  for(const [,label,value] of body.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>\s*<td\b[^>]*>([\s\S]*?)<\/td>/gi)){
    if(/^credit|copyright/i.test(plain(label)))credit=plain(value).replace(/ +([,:])/g,'$1');
    if(/^date:?$/i.test(plain(label)))stamp=Date.parse(plain(value)+' UTC');
  }
  if(!title||!url||!Number.isFinite(stamp))return null;
  // Rollover images have no article anchor. NASA supports YYMMDD permalinks.
  const date=new Date(stamp).toISOString().slice(0,10);
  const link=article||'https://science.nasa.gov/apod/?date='+date.slice(2).replaceAll('-','');
  return {title,article:link,url,alt,date,
    copyright:credit||'',explanation:explanation.slice(0,550),media_type:'image'};
}

async function picture(apiKey){
  if(apiKey){
    try{
      const response=await fetch('https://api.nasa.gov/planetary/apod?api_key='+encodeURIComponent(apiKey),{
        signal:AbortSignal.timeout(4000),cf:{cacheEverything:true,cacheTtlByStatus:{200:1800,'201-599':-1}}
      });
      if(response.ok){
        const item=await response.json();
        if(item?.title&&item.url&&['image','video'].includes(item.media_type)){
          return Response.json(item,{headers:{'Cache-Control':'public, max-age=900'}});
        }
      }
    }catch{}
  }
  try{
    const response=await fetch('https://science.nasa.gov/apod/',{
      signal:AbortSignal.timeout(7500),cf:{cacheEverything:true,cacheTtlByStatus:{200:1800,'201-599':-1}}
    });
    const item=response.ok&&dailyFeature(await response.text());
    if(item)return Response.json(item,{headers:{'Cache-Control':'public, max-age=900'}});
  }catch{}
  return Response.json({error:'Daily feature unavailable'},{status:502,headers:{'Cache-Control':'no-store'}});
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const endpoint = url.searchParams.get('endpoint');
  const apiKey = env.NASA_API_KEY;

  if (endpoint === 'apod') return picture(apiKey);
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'NASA_API_KEY not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  const endpoints = {
    asteroids: `https://api.nasa.gov/neo/rest/v1/feed?api_key=${apiKey}&${forwardParams(url, ['start_date','end_date'])}`,
    neo:       `https://api.nasa.gov/neo/rest/v1/neo/browse?api_key=${apiKey}`,
    mars:      `https://api.nasa.gov/insight_weather/?api_key=${apiKey}&feedtype=json&ver=1.0`,
    epic:      `https://api.nasa.gov/EPIC/api/natural?api_key=${apiKey}`,
  };

  if (!endpoint || !endpoints[endpoint]) {
    return new Response(JSON.stringify({ error: 'Unknown endpoint' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }

  try {
    const res = await fetch(endpoints[endpoint]);
    const data = await res.text();
    return new Response(data, {
      status: res.status,
      headers: {
        'Content-Type': res.headers.get('content-type') || 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
}

function forwardParams(url, keys) {
  return keys.filter(k => url.searchParams.has(k)).map(k => `${k}=${url.searchParams.get(k)}`).join('&');
}
