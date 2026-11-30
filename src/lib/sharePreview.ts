import type { Metadata } from 'next';

export type SharePreview = { kind: 'room' | 'user'; id: string; name: string; image: string;
  followers?: number; visitors?: number; isActive?: boolean };

export async function loadSharePreview(kind: SharePreview['kind'], id: string): Promise<SharePreview> {
  const fallback = { kind, id, name: kind === 'room' ? 'Yaro Voice Room' : 'Yaro Friend', image: '/default-avatar.webp' };
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) return fallback;
  try {
    const response = await fetch(`https://api.yaroapp.in/api/share/${kind}/${encodeURIComponent(id)}`,
      { next: { revalidate: 60 }, signal: AbortSignal.timeout(4000) });
    if (!response.ok) return fallback;
    const result = await response.json();
    if (!result.success || !result.data) return fallback;
    const preview = result.data as SharePreview;
    const image = /^https?:\/\//i.test(preview.image || '') ? preview.image
      : preview.image?.startsWith('/uploads/') ? `https://api.yaroapp.in${preview.image}` : fallback.image;
    return { ...fallback, ...preview, image };
  } catch { return fallback; }
}

export function shareMetadata(preview: SharePreview): Metadata {
  const isRoom = preview.kind === 'room';
  const title = isRoom ? `Voice Room #${preview.id} — ${preview.name} | Yaro` : `${preview.name} (ID: ${preview.id}) on Yaro`;
  const description = isRoom
    ? `I'm in room ${preview.name} ID ${preview.id} in Yaro, click the link to join me!`
    : `I made a lot of new friends in Yaro, so come and have a look. Download Yaro to find me! ${preview.name} | ID: ${preview.id}`;
  const url = `https://yaroapp.in/${isRoom ? 'room' : 'user'}/${encodeURIComponent(preview.id)}`;
  return {
    metadataBase: new URL('https://yaroapp.in'),
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: { index: false, follow: true },
    openGraph: {
      type: 'website',
      siteName: 'Yaro',
      title,
      description,
      url,
      images: [
        {
          url: preview.image,
          alt: preview.name,
          width: 600,
          height: 600,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [preview.image],
    },
  };
}
