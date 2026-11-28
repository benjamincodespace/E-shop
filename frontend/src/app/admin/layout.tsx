/**
 * The admin and seller consoles are private application screens, never search
 * results. robots.txt also blocks them; this header is the second lock.
 */
export const metadata = {
  title: 'Admin',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
