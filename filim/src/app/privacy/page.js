import LegalPage from '@/components/V2/legal/LegalPage';
import doc from '@/content/legal/privacy.json';

export const metadata = {
  title: 'Privacy Policy | FILM6',
  description: 'How FILM6 collects, uses and protects personal data: accounts, film and project submissions, cookies and your rights.',
  alternates: { canonical: 'https://www.film6.ai/privacy' },
};

export default function PrivacyPage() {
  return <LegalPage doc={doc} self='/privacy' eyebrow='Privacy' />;
}
