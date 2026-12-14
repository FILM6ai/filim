import LegalPage from '@/components/V2/legal/LegalPage';
import fallback from '@/content/legal/copyright.json';
import getLegalDoc from '@/utils/legalDoc';

export const metadata = {
  title: 'Copyright Policy | FILM6',
  description: 'How to report copyright infringement on FILM6, our notice and takedown procedure, counter-notifications and AI training policy.',
  alternates: { canonical: 'https://www.film6.ai/copyright' },
};

// The text is edited in the admin (Pages > Legal pages); see utils/legalDoc.js.
export const revalidate = 60;

export default async function CopyrightPage() {
  const doc = await getLegalDoc('copyright', fallback);
  return <LegalPage doc={doc} self='/copyright' eyebrow='Copyright' />;
}
