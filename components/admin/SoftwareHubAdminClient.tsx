'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import FounderEventSurveyAdminSection from '@/components/admin/FounderEventSurveyAdminSection';
import FounderSubmissionsAdminSection from '@/components/admin/FounderSubmissionsAdminSection';
import { useAdminSummary } from '@/components/admin/AdminSessionContext';
import DiscussionSection from '@/components/admin/softwareHub/DiscussionSection';
import MainMenu, { SOFTWARE_HUB_BASE_HREF } from '@/components/admin/softwareHub/MainMenu';
import MeetingSection from '@/components/admin/softwareHub/MeetingSection';
import ParticipantSection from '@/components/admin/softwareHub/ParticipantSection';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { Button } from '@/components/ui/Button';
import { SOFTWARE_HUB_SECTIONS, SOFTWARE_HUB_SECTION_KEYS } from '@/constants/adminSoftwareHubSections';

function SectionContent({ sectionKey }: { sectionKey: string }) {
  switch (sectionKey) {
    case 'promote':
      return <ParticipantSection category="promote" />;
    case 'cvopt':
      return <ParticipantSection category="cvopt" />;
    case 'discussion':
      return <DiscussionSection />;
    case 'founders':
      return <FounderSubmissionsAdminSection />;
    case 'founderSurvey':
      return <FounderEventSurveyAdminSection />;
    case 'tournament':
      return <ParticipantSection category="tavla" archived />;
    case 'hackathon':
      return <ParticipantSection category="vct" archived />;
    case 'typing':
      return <ParticipantSection category="typing" archived />;
    case 'meeting':
      return <MeetingSection />;
    default:
      return null;
  }
}

/**
 * Etkinlikler (Software Hub): `?section=<key>` opens one section, no param shows the section list.
 * Each section loads its own data; pending counts come from the shared admin summary.
 */
export default function SoftwareHubAdminClient() {
  const searchParams = useSearchParams();
  const { summary } = useAdminSummary();
  const requested = searchParams.get('section');
  const sectionKey = requested && SOFTWARE_HUB_SECTION_KEYS.has(requested) ? requested : null;
  const section = SOFTWARE_HUB_SECTIONS.find((item) => item.key === sectionKey) ?? null;
  const [showArchive, setShowArchive] = useState(false);

  const pending = {
    promote: summary?.events.promote,
    cvopt: summary?.events.cvopt,
    discussion: summary?.events.discussion,
    founders: summary?.events.founders,
  };

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminPageHeader
        eyebrow={section ? (section.archived ? 'Etkinlikler / Arşiv' : 'Etkinlikler') : 'Topluluk'}
        title={section ? section.label : 'Etkinlikler'}
        description={
          section
            ? section.description
            : 'Topluluk etkinliklerinin başvuruları, tartışma mesajları ve founder anketi. Geçmiş etkinlikler arşivde.'
        }
        actions={
          section ? (
            <Button href={SOFTWARE_HUB_BASE_HREF} variant="outline" size="sm">
              Tüm etkinlikler
            </Button>
          ) : null
        }
      />

      <div className="px-4 py-8 sm:px-6 lg:px-9">
        {section ? (
          // Keyed so switching sections remounts and reloads the section's own data.
          <SectionContent key={section.key} sectionKey={section.key} />
        ) : (
          <MainMenu pending={pending} showArchive={showArchive} onToggleArchive={() => setShowArchive((value) => !value)} />
        )}
      </div>
    </div>
  );
}
