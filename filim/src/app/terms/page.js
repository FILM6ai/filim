import LegalPage from '@/components/V2/legal/LegalPage';
import doc from '@/content/legal/terms.json';

// FILM6 Terms of Use (3 Dec 2026), as provided by FILM6. The earlier text
// edited in the admin (Pages > Terms) is replaced by this document.
export const metadata = {
  title: 'Terms of Use | FILM6',
  description: 'FILM6 Terms of Use: platform access, Creator Space, film submissions, intellectual property, AI training and content participation.',
  alternates: { canonical: 'https://www.film6.ai/terms' },
};

export default function TermsPage() {
  return <LegalPage doc={doc} self='/terms' eyebrow='Terms' />;
}
