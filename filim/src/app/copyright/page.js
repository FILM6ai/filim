import LegalPage from '@/components/V2/legal/LegalPage';
import doc from '@/content/legal/copyright.json';

export const metadata = {
  title: 'Copyright Policy | FILM6',
  description: 'How to report copyright infringement on FILM6, our notice and takedown procedure, counter-notifications and AI training policy.',
  alternates: { canonical: 'https://www.film6.ai/copyright' },
};

export default function CopyrightPage() {
  return <LegalPage doc={doc} self='/copyright' eyebrow='Copyright' />;
}
