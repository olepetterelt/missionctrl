export async function news(feed) {
  const res=await fetch('/exploration-feed?feed='+feed,{signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error();
  const doc=new DOMParser().parseFromString(await res.text(),'application/xml');
  return Array.from(doc.querySelectorAll('item'),item=>({
    title:item.querySelector('title')?.textContent.trim(),
    href:item.querySelector('link')?.textContent.trim(),
    date:Date.parse(item.querySelector('pubDate')?.textContent)
  })).filter(r=>r.title && /^https:\/\/www\.nasa\.gov\//.test(r.href) && Number.isFinite(r.date));
}
