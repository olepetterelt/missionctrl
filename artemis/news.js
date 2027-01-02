export async function news(feed) {
  let text;
  if(window.spaceData?.publication)text=await spaceData.publication(feed);
  else{
    const res=await fetch('/exploration-feed?feed='+feed,{signal:AbortSignal.timeout(9000)});
    if(!res.ok)throw Error();
    text=await res.text();
  }
  const doc=new DOMParser().parseFromString(text,'application/xml');
  return Array.from(doc.querySelectorAll('item'),item=>({
    title:item.querySelector('title')?.textContent.trim(),
    href:item.querySelector('link')?.textContent.trim(),
    date:Date.parse(item.querySelector('pubDate')?.textContent)
  })).filter(r=>r.title && /^https:\/\/www\.nasa\.gov\//.test(r.href) && Number.isFinite(r.date));
}
