import { Radio } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Panel } from '@/components/ui/Panel'

const UPCOMING_STATION_ITEMS = [
  'Official CPCB / GPCB station readings (requires private data.gov.in / OpenAQ v3 server proxy)',
  'Verified physical monitoring-station coordinates & metadata',
  'Sensor registration details, active physical counts & connectivity status',
  'Official station-based historical archives for direct comparison against modeled estimates',
]

export function Phase6IntegrationNotice() {
  return (
    <Panel
      title="Official Station Analytics"
      subtitle="Reserved for Phase 6 secure backend integration"
      action={
        <Badge tone="info" className="px-2.5 py-1">
          Phase 6 Integration
        </Badge>
      }
    >
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
        <div
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage-50 text-forest-600"
        >
          <Radio size={19} />
        </div>
        <div className="space-y-2 text-xs text-ink-secondary">
          <p>
            All charts and reports above use verified{' '}
            <strong>Open-Meteo / CAMS modeled estimates</strong> at four
            regional reference points. The following official station analytics
            require private government/OpenAQ API keys stored on a server-side
            proxy and are intentionally kept unavailable until Phase 6:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-ink-subtle">
            {UPCOMING_STATION_ITEMS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  )
}
