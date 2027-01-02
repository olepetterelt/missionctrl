function feedElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function feedLink(url) {
  try {
    const link = new URL(url);
    if (link.protocol === 'https:' || link.protocol === 'http:') return link.href;
  } catch {}
  return '';
}

function externalFeedLink(url, text) {
  const anchor = feedElement('a', '', text);
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  return anchor;
}

async function renderAPOD(container, imageTextLimit = 180) {
  const fallback=()=>{
    const message=feedElement('div','apod-unavailable','Image unavailable. ');
    const link=externalFeedLink('https://science.nasa.gov/apod/', 'Visit NASA →');
    link.className='apod-link';
    message.append(link);
    container.replaceChildren(message);
  };
  try {
    const response = await fetch('/nasa?endpoint=apod',{signal:AbortSignal.timeout(14000)});
    if (!response.ok) throw new Error('APOD request failed');
    const { media_type, title, explanation, url, hdurl, date, copyright, article, alt } = await response.json();
    const mediaUrl = feedLink(url);
    if (!mediaUrl || typeof title !== 'string' || !title.trim() ||
        (media_type !== 'image' && media_type !== 'video')) {
      throw new Error('Invalid APOD response');
    }

    const isImage = media_type === 'image';
    const limit = isImage ? imageTextLimit : 200;
    const text = typeof explanation === 'string' ? explanation : '';
    const summary = text.length > limit ? text.slice(0, limit) + '…' : text;
    const heading = feedElement('div', 'apod-title', title);
    const description = feedElement('div', 'apod-desc', summary);
    const credit=feedElement('div','apod-desc',[date,copyright].filter(Boolean).join(' · '));
    const source=externalFeedLink(feedLink(article)||'https://science.nasa.gov/apod/','NASA Science →');
    source.className='apod-link';
    if (isImage) {
      const link = externalFeedLink(feedLink(hdurl) || mediaUrl, '');
      link.title = 'Open full-size image';
      const image = feedElement('img', 'apod-img', '');
      image.alt = alt||title;
      image.onerror=()=>{
        if(image.src===mediaUrl)return fallback();
        image.src=mediaUrl;
      };
      const preview=new URL(mediaUrl);
      if(preview.origin==='https://assets.science.nasa.gov'&&preview.pathname.startsWith('/dynamicimage/')&&+preview.searchParams.get('w')>768){
        preview.searchParams.delete('h');
        preview.searchParams.set('w','768');
      }
      image.src=preview.href;
      link.append(image);
      container.replaceChildren(link, heading, credit, description, source);
    } else {
      const link = externalFeedLink(mediaUrl, 'Watch →');
      link.className = 'apod-link';
      container.replaceChildren(heading, credit, description, link);
    }
  } catch {fallback();}
}
