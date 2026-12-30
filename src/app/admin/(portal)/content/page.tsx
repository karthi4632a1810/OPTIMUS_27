import { requirePage } from '@/lib/auth';
import { getActiveEvent } from '@/lib/event';
import { PageHeader } from '@/components/ui';
import { EventForm } from '@/components/admin/EventForm';
import { CrudManager } from '@/components/admin/CrudManager';
import { Tabs } from '@/components/admin/Tabs';
export default async function Content() {
  await requirePage('content.manage');
  const ev = await getActiveEvent();
  const details = [
    { title: 'Event identity', fields: [
      { name: 'name', label: 'Event name'}, { name: 'year', label: 'Event year', type: 'number'as const }, { name: 'edition_label', label: 'Edition label', hint: 'e.g. Tenth Edition'},
      { name: 'theme', label: 'Event theme'}, { name: 'tagline', label: 'Tagline (hero)', span: true }, { name: 'logo_url', label: 'Event logo', type: 'image'as const },
      { name: 'institution_logo_url', label: 'Institution logo', type: 'image'as const, hint: 'Upload only official, authorised artwork'}, { name: 'banner_url', label: 'Homepage banner photograph', type: 'image'as const, hint: 'Wide campus/conference photo, ≥ 2000px; shown behind the hero with a navy overlay'},
      { name: 'brochure_url', label: 'Brochure (PDF)', type: 'file'as const }, { name: 'institution_name', label: 'Institution name'}, { name: 'organising_department', label: 'Organising department'},
    ] },
    { title: 'Dates & registration window', fields: [
      { name: 'start_date', label: 'Event start date', type: 'date'as const }, { name: 'end_date', label: 'Event end date', type: 'date'as const },
      { name: 'registration_opens_at', label: 'Registration opens', type: 'datetime'as const }, { name: 'registration_closes_at', label: 'Registration closes', type: 'datetime'as const },
    ] },
    { title: 'About the event', fields: [
      { name: 'overview', label: 'Conference overview', type: 'textarea'as const }, { name: 'objectives', label: 'Event objectives (one per line)', type: 'textarea'as const },
      { name: 'target_audience', label: 'Target audience (one per line)', type: 'textarea'as const }, { name: 'highlights', label: 'Academic highlights (one per line)', type: 'textarea'as const },
      { name: 'welcome_message', label: 'Welcome message', type: 'textarea'as const }, { name: 'welcome_by', label: 'Welcome message by'}, { name: 'welcome_by_designation', label: 'Designation'},
    ] },
    { title: 'Venue & contact', fields: [
      { name: 'venue_name', label: 'Venue name'}, { name: 'venue_address', label: 'Venue address', span: true }, { name: 'map_url', label: 'Google Maps link'},
      { name: 'map_embed_url', label: 'Google Maps embed URL', hint: 'Google Maps › Share › Embed a map › copy the src URL'}, { name: 'contact_email', label: 'Contact email'},
      { name: 'contact_phone', label: 'Contact phone'}, { name: 'contact_whatsapp', label: 'WhatsApp number'}, { name: 'instagram_url', label: 'Instagram URL'}, { name: 'contact_address', label: 'Postal address', span: true },
    ] },
    { title: 'Terms & policies', fields: [
      { name: 'terms', label: 'Terms of registration', type: 'textarea'as const }, { name: 'cancellation_policy', label: 'Registration & cancellation policy', type: 'textarea'as const }, { name: 'privacy_policy', label: 'Privacy policy', type: 'textarea'as const },
    ] },
  ];
  return (
    <>
      <PageHeader title="Event content" subtitle="Everything on the public website is edited here — no code changes needed. Reuse for next year by updating these values."/>
      <Tabs tabs={[
        { key: 'event', label: 'Event details', content: <EventForm event={ev} groups={details} /> },
        { key: 'fees', label: 'Categories & fees', content: <CrudManager entity="categories"canEdit title=""description="Delegate categories and conference fees shown on the registration form"/> },
        { key: 'coupons', label: 'Coupons & discounts', content: <div className="space-y-6"><CrudManager entity="coupons"canEdit /><CrudManager entity="discount_rules"canEdit /></div> },
        { key: 'committee', label: 'Organising committee', content: <CrudManager entity="committee"canEdit title=""/> },
        { key: 'sponsors', label: 'Sponsors', content: <CrudManager entity="sponsors"canEdit title=""/> },
        { key: 'faqs', label: 'FAQs', content: <CrudManager entity="faqs"canEdit title=""/> },
        { key: 'gallery', label: 'Gallery', content: <CrudManager entity="gallery"canEdit title=""/> },
      ]} />
    </>
  );
}
