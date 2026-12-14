import LegalPage from '@/components/V2/legal/LegalPage';
import fallback from '@/content/legal/terms.json';
import getLegalDoc from '@/utils/legalDoc';

// FILM6 Terms of Use. The old Quill text (Pages > Terms, /api/term) is no
// longer used; the bundled JSON is FILM6's 3 Dec 2026 version.
export const metadata = {
  title: 'Terms of Use | FILM6',
  description: 'FILM6 Terms of Use: platform access, Creator Space, film submissions, intellectual property, AI training and content participation.',
  alternates: { canonical: 'https://www.film6.ai/terms' },
};

// The text is edited in the admin (Pages > Legal pages); see utils/legalDoc.js.
export const revalidate = 60;

export default async function TermsPage() {
  const doc = await getLegalDoc('terms', fallback);
  return <LegalPage doc={doc} self='/terms' eyebrow='Terms' />;
}
