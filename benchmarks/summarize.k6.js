import http from 'k6/http'
import exec from 'k6/execution'
import { Counter, Rate, Trend } from 'k6/metrics'

const shortSamples = [
  'Docker packages applications into containers. A named volume keeps data available when a container is replaced.',
  'A hospital added evening appointments at two clinics. The trial runs for six weeks. Saturday hours are unchanged.',
  'The engineering team paused a rollout after detecting higher latency. It restored the previous version and opened an investigation.',
]

const longSamples = [
  `The Riverton Library will trial extended evening hours at its North and East branches from March 3 to April 13. Both branches will close at 8 p.m. on Tuesdays and Thursdays during the trial. The Central branch and weekend hours will remain unchanged. The library board funded the trial from money already set aside for community programming. No membership fee or reservation is required. Staff will count visits, room bookings, and computer use separately so they can see which services actually draw visitors after 6 p.m.

  The library will publish an evaluation in May. The evaluation will include a short survey that visitors can complete in print or online. The board will consider whether the hours should become permanent at its June meeting. It has made no commitment to extend the trial. People who usually collect reserved books at another branch may request a transfer to North or East using the regular reservation system. Books will still be held for the usual pickup period.`,
  `The city water department will replace a valve on Cedar Avenue on August 12. The work is scheduled from 9 a.m. to 1 p.m. and affects the 400 and 500 blocks only. Homes on adjacent streets should keep service. If heavy rain prevents the work, the replacement will move to August 14 at the same time. The department will send a second notice if the date changes. Crews will leave one lane open, although drivers may have to wait for a flagger near the work site.

  The replacement is part of a maintenance schedule and follows routine inspections. Crews will test pressure before restoring service. Residents may see cloudy water briefly after service returns. The department advises residents on the affected blocks to run the cold tap until the water clears and to use the published service number if the issue persists. A separate resurfacing project later in the month has its own schedule. The valve replacement does not change that project.`,
]

const workload = __ENV.WORKLOAD || 'short'
const samples = workload === 'long' ? longSamples : shortSamples
const duration = __ENV.DURATION || '60s'
const rate = Number(__ENV.RATE || 1)
const timeUnit = __ENV.TIME_UNIT || '1s'
const gracefulStop = '75s'
const scenarios = {
  smoke: { executor: 'shared-iterations', vus: 1, iterations: 1, maxDuration: '75s' },
  concurrency: { executor: 'constant-vus', vus: Number(__ENV.VUS || 1), duration, gracefulStop },
  arrival: {
    executor: 'constant-arrival-rate', rate, timeUnit, duration,
    preAllocatedVUs: 8, maxVUs: 24, gracefulStop,
  },
  spike: {
    executor: 'ramping-arrival-rate', startRate: rate, timeUnit,
    preAllocatedVUs: 10, maxVUs: 30, gracefulStop,
    stages: [
      { duration: '15s', target: rate },
      { duration: '1s', target: Number(__ENV.PEAK_RATE || rate * 3) },
      { duration: '20s', target: Number(__ENV.PEAK_RATE || rate * 3) },
      { duration: '1s', target: rate },
      { duration: '20s', target: rate },
    ],
  },
}

export const options = {
  scenarios: { summaries: scenarios[__ENV.PROFILE || 'concurrency'] },
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'],
}

const startedRequests = new Counter('summaries_started')
const completed = new Counter('summaries_completed')
const completionRate = new Rate('summary_completion_rate')
const completionTime = new Trend('summary_completion_ms', true)
const rateLimited = new Counter('summary_http_429')
const unavailable = new Counter('summary_http_503')
const timeouts = new Counter('summary_timeouts')
const otherFailures = new Counter('summary_other_failures')

export default function () {
  const index = exec.scenario.iterationInTest % samples.length
  startedRequests.add(1)
  const started = Date.now()
  const response = http.post(
    'http://127.0.0.1:8080/api/summaries',
    JSON.stringify({ text: samples[index] }),
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: '70s',
      tags: { workload, sample: String(index) },
    },
  )

  let success = false
  if (response.status === 200) {
    try {
      const summary = response.json('summary')
      success = typeof summary === 'string' && summary.trim().length > 0
    } catch {
      // Invalid response JSON counts as a failed summary.
    }
  }

  completionRate.add(success)
  if (success) {
    completed.add(1)
    completionTime.add(Date.now() - started)
  } else if (response.status === 429) {
    rateLimited.add(1)
  } else if (response.status === 503) {
    unavailable.add(1)
  } else if (response.status === 504 || (response.status === 0 && /timeout/i.test(response.error || ''))) {
    timeouts.add(1)
  } else {
    otherFailures.add(1)
  }
}

export function handleSummary(data) {
  const destination = __ENV.SUMMARY_FILE || 'stdout'
  return { [destination]: JSON.stringify(data, null, 2) + '\n' }
}
