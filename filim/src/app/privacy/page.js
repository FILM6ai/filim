import LegalPage from '@/components/V2/legal/LegalPage';
import fallback from '@/content/legal/privacy.json';
import getLegalDoc from '@/utils/legalDoc';

export const metadata = {
  title: 'Privacy Policy | FILM6',
  description: 'How FILM6 collects, uses and protects personal data: accounts, film and project submissions, cookies and your rights.',
  alternates: { canonical: 'https://www.film6.ai/privacy' },
};

// The text is edited in the admin (Pages > Legal pages); see utils/legalDoc.js.
export const revalidate = 60;

export default async function PrivacyPage() {
  const doc = await getLegalDoc('privacy', fallback);
  return <LegalPage doc={doc} self='/privacy' eyebrow='Privacy' />;
}
