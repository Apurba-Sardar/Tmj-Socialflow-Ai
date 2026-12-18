import { redirect } from 'next/navigation';

import { AppShell } from '@/components/navigation/app-shell';
import { WordPressAutomation } from '@/components/wordpress/wordpress-automation';
import { getCurrentUser } from '@/lib/auth';

export default async function AutomationPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return (
    <AppShell
      subtitle="Automatically discover new WordPress posts and publish them to your connected channels."
      title="Automation"
      user={user}
    >
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
        <WordPressAutomation user={user} />
      </main>
    </AppShell>
  );
}
