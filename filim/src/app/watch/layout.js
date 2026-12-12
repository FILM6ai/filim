// FILM6 Watch, public since 10 Dec. Title and description come from the CMS
// (Admin > FILM6 TV > Watch page - Google & sharing), with a built-in fallback.
import { pageMetadata } from '@/utils/siteMeta';

export async function generateMetadata() {
  return pageMetadata('watch', '/watch');
}

export default function WatchLayout({ children }) {
  return children;
}
