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
  try {
    const response = await fetch('/nasa?endpoint=apod');
    if (!response.ok) throw new Error('APOD request failed');
    const { media_type, title, explanation, url, hdurl } = await response.json();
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
    if (isImage) {
      const link = externalFeedLink(feedLink(hdurl) || mediaUrl, '');
      link.title = 'Open full-size image';
      const image = feedElement('img', 'apod-img', '');
      image.src = mediaUrl;
      image.alt = title;
      link.append(image);
      container.replaceChildren(link, heading, description);
    } else {
      const link = externalFeedLink(mediaUrl, 'Watch →');
      link.className = 'apod-link';
      container.replaceChildren(heading, description, link);
    }
  } catch {
    const message = feedElement('div', 'apod-unavailable', 'APOD unavailable. ');
    const link = externalFeedLink('https://apod.nasa.gov', 'Visit APOD →');
    link.className = 'apod-link';
    message.append(link);
    container.replaceChildren(message);
  }
}
