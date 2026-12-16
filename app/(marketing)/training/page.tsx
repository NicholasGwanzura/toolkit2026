import { ButtonLink } from '@/components/marketing/Button';
import TrainingCalendar from '@/components/events/TrainingCalendar';
import ObservanceDays from '@/components/events/ObservanceDays';

export default function TrainingPage() {
  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      {/* Hero */}
      <section className="pt-28 sm:pt-32 pb-10 sm:pb-12 " style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs sm:text-sm font-semibold" style={{ color: '#7A6A54' }}>
                Events
              </p>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mt-3 tracking-tight" style={{ color: '#1C1917' }}>
Upcoming Training Sessions
              </h1>
              <p className="mt-4 max-w-2xl text-gray-600 leading-relaxed text-base sm:text-lg">
                Browse the month, filter by province, topic, type of training, host or key dates, and contact us to reserve a seat. Sessions run at HEVACRAZ centres and partner polytechnics across Zimbabwe.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <ButtonLink href="/login?next=%2Flearn">Sign In to the Learning Hub</ButtonLink>
              <ButtonLink href="/join" variant="secondary">
                New Here? Join First
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        <TrainingCalendar reserveHref="/contact">
          <ObservanceDays />
        </TrainingCalendar>
      </div>
    </div>
  );
}
