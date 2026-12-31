// The scholarships. Every fact here was read from the funder's own words on CHECKED.
// source 'page':   we opened the official page or document ourselves.
// source 'search': the official page blocked us, so we relied on its text in search results.
//
// Rules: ask = the question id. no = answers that rule it out. check = answers that need a closer look.
// windows: open is left out when the round had already opened and we did not confirm the date.
// need finishes the sentence "Needs …". later = something that can still change, like work experience.
import { UPDATES } from './updates.js';

export const CHECKED = '2026-12-31'; // the day a person last read every entry
export const SCANNED = UPDATES.checked; // the day the scan last ran

const YOUNG = ['a35', 'o36'];

export const LIST = [
  {
    id: 'ptdf', tag: 'PTDF', name: 'PTDF Overseas Scholarship', host: 'Petroleum Technology Development Fund', to: 'UK, Germany, France, Malaysia', short: 'UK / Europe',
    places: ['uk', 'europe', 'asia'], source: 'page', url: 'https://scholarship.ptdf.gov.ng/guidelines',
    covers: 'Tuition, flights, health insurance and living costs',
    windows: [{ close: '2027-02-10', note: 'Aim for 8 February. We saw both 9 and 10 February in official text.' }],
    first: 'Verify your NIN, then pick a course from PTDF’s approved list.',
    also: ['Five O’Level credits, with English and Maths', 'A course linked to oil, gas or energy', 'A statement of purpose of up to 500 words'],
    rules: [
      { ask: 'grade', no: ['third'], check: ['22'], need: 'a 2:1, or a 2:2 with oil and gas experience' },
      { ask: 'nysc', no: ['serving', 'no'], check: ['exempt'], need: 'a completed NYSC', later: true },
      { ask: 'field', check: ['science', 'business', 'law', 'arts'], need: 'a course that serves the oil and gas industry' },
    ],
  },
  {
    id: 'si', tag: 'Sweden', name: 'SI Scholarship for Global Professionals', host: 'Swedish Institute', to: 'Sweden', short: 'Sweden',
    places: ['europe'], source: 'page', url: 'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/',
    covers: 'Tuition, SEK 12,000 a month, a travel grant and insurance',
    windows: [{ open: '2026-10-16', close: '2027-01-15', note: 'Course application. The scholarship form itself is open 8 to 24 February 2027.' }],
    first: 'Apply for a Swedish master’s at UniversityAdmissions.se by 15 January.',
    also: ['Proof of leadership at work, in business or in civil society', 'A master’s on the SI list'],
    rules: [{ ask: 'work', no: ['none'], check: ['y1'], need: '3,000 hours of work before February 2027', later: true }],
  },
  {
    id: 'jjwbgsp', tag: 'World Bank', name: 'Joint Japan/World Bank Scholarship', host: 'World Bank and Japan', to: '44 listed master’s programmes', short: 'Worldwide',
    places: ['uk', 'europe', 'africa', 'america', 'asia'], source: 'page', url: 'https://www.worldbank.org/en/programs/scholarships/jj-wbgsp',
    covers: 'Tuition, living costs, flights, health insurance and travel allowance',
    windows: [{ open: '2027-01-18', close: '2027-02-26' }, { open: '2027-03-29', close: '2027-05-21' }],
    first: 'Get an unconditional offer from one of the listed programmes. They send the form to shortlisted people.',
    also: ['A first degree earned at least 3 years ago', 'A paid, full-time development job now', 'An unconditional offer, apart from funding'],
    rules: [{ ask: 'work', no: ['none', 'y1', 'y2'], check: ['y3'], need: '3 years of paid development work', later: true }],
  },
  {
    id: 'mandela', tag: 'Mandela', name: 'Mandela Rhodes Scholarship', host: 'Mandela Rhodes Foundation', to: 'South Africa', short: 'South Africa',
    places: ['africa'], source: 'page', url: 'https://www.mandelarhodes.org/scholarship/apply/', finalOk: true,
    covers: 'Tuition, accommodation, meals, medical aid and flights',
    windows: [{ open: '2027-03-09', close: '2027-04-14' }],
    first: 'Ask three people for recommendation letters before it opens on 9 March.',
    also: ['A place at a South African university', 'Your first degree finished by 1 January 2028'],
    rules: [
      { ask: 'age', no: YOUNG, check: ['a29'], need: 'you to be under 30 when it starts' },
      { ask: 'grade', no: ['22', 'third'], need: 'a 2:1, or above 70%' },
    ],
  },
  {
    id: 'turkiye', tag: 'Türkiye', name: 'Türkiye Scholarships', host: 'Government of Türkiye', to: 'Türkiye', short: 'Türkiye',
    places: ['europe', 'asia'], source: 'page', url: 'https://turkiyeburslari.gov.tr/en',
    covers: 'Tuition, a monthly stipend, accommodation, flights and health insurance',
    windows: [{ open: '2027-01-10', close: '2027-02-20', expected: true, note: 'These are its usual yearly dates. The 2027 call was not out when we checked.' }],
    first: 'Scan your certificate, transcript and passport so you’re ready on 10 January.',
    also: ['A free online application. No agent is needed'],
    rules: [
      { ask: 'age', no: YOUNG, need: 'you to be under 30' },
      { ask: 'grade', no: ['third'], check: ['21', '22'], need: 'an average of about 75%' },
    ],
  },
  {
    id: 'gates', tag: 'Gates', name: 'Gates Cambridge Scholarship', host: 'Gates Cambridge Trust', to: 'University of Cambridge', short: 'Cambridge, UK',
    places: ['uk'], source: 'page', url: 'https://www.gatescambridge.org/apply/timeline/',
    covers: 'Full cost of study, living costs, flights and visa',
    windows: [{ close: '2027-01-06', note: 'Some courses closed on 8 December. Check yours in the course directory.' }],
    first: 'Check your course’s funding deadline today, then submit with references by 6 January.',
    also: ['Admission to a full-time Cambridge course', 'Very strong results and leadership'],
    rules: [{ ask: 'grade', check: ['22', 'third'], need: 'the high grade your Cambridge course asks for' }],
  },
  {
    id: 'cambridge', tag: 'Cambridge', name: 'Mastercard Foundation Scholars, Cambridge', host: 'University of Cambridge', to: 'University of Cambridge', short: 'Cambridge, UK',
    places: ['uk'], source: 'page', url: 'https://www.mastercardfoundation.fund.cam.ac.uk/apply/eligibility',
    covers: 'A funded master’s with leadership training',
    windows: [{ close: '2027-01-06', note: 'The date depends on your course, and some have closed.' }],
    first: 'Check your course’s funding deadline today. Many close on 6 January.',
    also: ['You’re from, and live in, an African country', 'A commitment to climate and sustainability work', 'Most full-time master’s, but not the MBA'],
    rules: [{ ask: 'grade', no: ['third'], check: ['22'], need: 'a First or a 2:1, depending on the course' }],
  },
  {
    id: 'oxford', tag: 'Oxford', name: 'Mastercard Foundation Scholars, Oxford', host: 'Africa Oxford Initiative', to: 'University of Oxford', short: 'Oxford, UK',
    places: ['uk'], source: 'search', url: 'https://www.afox.ox.ac.uk/education/mastercard-foundation-scholars-program-at-the-university-of-oxford',
    covers: 'A funded one-year taught master’s',
    windows: [{ close: '2027-01-07', note: 'The date depends on your course. Several fall between 5 and 7 January.' }],
    first: 'Apply for an eligible one-year Oxford master’s by its funding deadline. There’s no separate form.',
    also: ['You’re a citizen of, and live in, an African country', 'A course on the eligible list'],
    rules: [{ ask: 'grade', check: ['22', 'third'], need: 'the high grade your Oxford course asks for' }],
  },
  {
    id: 'clarendon', tag: 'Clarendon', name: 'Clarendon Scholarship', host: 'University of Oxford', to: 'University of Oxford', short: 'Oxford, UK',
    places: ['uk'], source: 'search', url: 'https://www.ox.ac.uk/admissions/graduate/fees-and-funding/funding/clarendon/applicants',
    covers: 'Course fees and a grant for living costs',
    windows: [{ close: '2027-01-07', note: 'The date depends on your course. Several fall between 5 and 7 January.' }],
    first: 'Apply for your Oxford course by its December or January deadline. You’re considered automatically.',
    also: ['Admission to an Oxford graduate course'],
    rules: [{ ask: 'grade', check: ['22', 'third'], need: 'the high grade your Oxford course asks for' }],
  },
  {
    id: 'glocal', tag: 'GLOCAL', name: 'GLOCAL Erasmus Mundus Master’s', host: 'Seven partner universities', to: 'UK and Europe', short: 'Europe',
    places: ['uk', 'europe'], source: 'page', url: 'https://globallocal-erasmusmundus.eu/', finalOk: true,
    covers: 'Participation costs and a monthly living allowance',
    windows: [{ close: '2027-01-14', note: 'Closes at 1pm UK time.' }],
    first: 'Choose a track and send the scholarship application by 14 January, 1pm UK time.',
    also: ['A two-year course on global markets and creative industries'],
    rules: [
      { ask: 'grade', check: ['22', 'third'], need: 'the grade the course page asks for' },
      { ask: 'field', check: ['energy', 'science', 'law'], need: 'a background that suits business and culture' },
    ],
  },
  {
    id: 'imsiss', tag: 'IMSISS', name: 'IMSISS Erasmus Mundus Master’s', host: 'Security, Intelligence and Strategic Studies', to: 'UK and Europe', short: 'Europe',
    places: ['uk', 'europe'], source: 'page', url: 'https://www.securityintelligence-erasmusmundus.eu/', finalOk: true,
    covers: 'Participation costs and a monthly living allowance',
    windows: [{ close: '2027-01-07', note: 'Closes at 1pm UK time.' }],
    first: 'Send the scholarship application by 7 January, 1pm UK time.',
    also: ['A two-year course on security and intelligence'],
    rules: [
      { ask: 'grade', check: ['22', 'third'], need: 'the grade the course page asks for' },
      { ask: 'field', check: ['energy', 'science', 'business', 'arts'], need: 'a background that suits security studies' },
    ],
  },
  {
    id: 'erasmus', tag: 'Erasmus', name: 'Other Erasmus Mundus Master’s', host: 'European Union', to: 'Two or more countries', short: 'Europe',
    places: ['europe'], source: 'page', url: 'https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en', finalOk: true,
    covers: 'Participation costs and a monthly living allowance',
    windows: [], varies: 'Each course sets its own date. Many close between October and January.',
    first: 'Search the official catalogue for your subject, then check each course’s date.',
    also: ['You apply to each course directly'],
    rules: [{ ask: 'grade', check: ['22', 'third'], need: 'the grade each course asks for' }],
  },
  {
    id: 'daad', tag: 'DAAD', name: 'DAAD EPOS Scholarship', host: 'German Academic Exchange Service', to: 'Germany', short: 'Germany',
    places: ['europe'], source: 'search', url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=50076777',
    covers: 'Living costs, travel and health insurance',
    windows: [], varies: 'Each course sets its own date, and many have closed for 2027.',
    first: 'Open the DAAD course list and check which dates are still ahead.',
    also: ['A first degree that’s normally no more than 6 years old', 'A course on the EPOS list'],
    rules: [
      { ask: 'work', no: ['none', 'y1'], need: '2 years of related work after your degree', later: true },
      { ask: 'grade', check: ['22', 'third'], need: 'the strong grade each course asks for' },
      { ask: 'field', check: ['law', 'arts'], need: 'a course on the EPOS development list' },
    ],
  },
  {
    id: 'chevening', tag: 'Chevening', name: 'Chevening Scholarship', host: 'UK Government', to: 'Any UK university', short: 'UK',
    places: ['uk'], source: 'page', url: 'https://www.chevening.org/scholarship/nigeria/',
    covers: 'A fully funded one-year master’s',
    windows: [], next: 'The 2027 round is closed. The last one opened in August and closed in October.',
    first: 'Log your work hours now, and shortlist three UK courses before August.',
    also: ['A return to Nigeria for at least 2 years afterwards'],
    rules: [
      { ask: 'work', no: ['none'], check: ['y1'], need: '2,800 hours of work after your degree', later: true },
      { ask: 'grade', check: ['22', 'third'], need: 'a grade that gets you into a UK master’s' },
    ],
  },
  {
    id: 'shared', tag: 'Shared', name: 'Commonwealth Shared Scholarship', host: 'Commonwealth Scholarship Commission', to: 'Listed UK courses', short: 'UK',
    places: ['uk'], source: 'page', url: 'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-shared-scholarships-applications/',
    covers: 'Tuition, flights and £1,712 a month (more in London)',
    windows: [], next: 'The 2027 round closed on 10 December 2026.',
    first: 'Collect full transcripts now. Missing pages rule people out.',
    also: ['You live in a Commonwealth country'],
    rules: [{ ask: 'grade', no: ['third'], check: ['22'], need: 'a 2:1, or a 2:2 with a relevant postgraduate qualification' }],
  },
  {
    id: 'commonwealth', tag: 'C’wealth', name: 'Commonwealth Master’s Scholarship', host: 'Commonwealth Scholarship Commission', to: 'UK', short: 'UK',
    places: ['uk'], source: 'page', url: 'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/',
    covers: 'Tuition, flights and £1,712 a month (more in London)',
    windows: [], next: 'The 2027 round is closed. Nigeria’s nominating agency can set an earlier date than the UK.',
    first: 'Find Nigeria’s nominating agency on the official page and learn its own deadline.',
    also: ['Nomination by an approved body', 'You couldn’t afford UK study without it'],
    rules: [{ ask: 'grade', no: ['third'], check: ['22'], need: 'a 2:1, or a 2:2 with a relevant postgraduate qualification' }],
  },
  {
    id: 'rhodes', tag: 'Rhodes', name: 'Rhodes Scholarship, West Africa', host: 'Rhodes Trust', to: 'University of Oxford', short: 'Oxford, UK',
    places: ['uk'], source: 'page', url: 'https://www.rhodeshouse.ox.ac.uk/scholarships/applications/west-africa/',
    covers: 'Oxford fees and living costs',
    windows: [], next: 'The last round opened on 1 June and closed on 27 August 2026.',
    first: 'Start your personal statement and line up referees before June.',
    also: ['Five of the last ten years lived in West Africa'],
    rules: [
      { ask: 'age', no: YOUNG, check: ['a29'], need: 'you to be 18 to 24, or a little older in a few cases' },
      { ask: 'grade', no: ['21', '22', 'third'], need: 'a First Class' },
    ],
  },
  {
    id: 'casement', tag: 'Ireland', name: 'Roger Casement Fellowship', host: 'Government of Ireland', to: 'Ireland', short: 'Ireland',
    places: ['europe'], source: 'page', url: 'https://www.ireland.ie/en/ireland-fellows-programme/applying-for-the-ireland-fellows-programme/ireland-fellows-roger-casement/', mastersNo: true,
    covers: 'A funded master’s in law, human rights or governance',
    windows: [], next: 'It’s for Nigerians only. Ireland’s last Africa round closed on 26 July 2026.',
    first: 'Read the course directory, and check the page from June.',
    also: ['Work that relates directly to the course'],
    rules: [
      { ask: 'field', no: ['energy', 'science', 'business', 'arts'], need: 'a course in law, human rights or governance' },
      { ask: 'work', no: ['none', 'y1', 'y2'], need: '3 years of related work', later: true },
      { ask: 'grade', no: ['third'], check: ['22'], need: 'a 2:1, or a 2:2 with strong related work' },
    ],
  },
  {
    id: 'edinburgh', tag: 'Edinburgh', name: 'Mastercard Foundation Scholars, Edinburgh', host: 'University of Edinburgh', to: 'Scotland or online', short: 'Edinburgh, UK',
    places: ['uk'], source: 'search', url: 'https://edinburgh-global.ed.ac.uk/mastercard-foundation-scholars-program/apply-for-a-scholarship/eligibility', mastersNo: true,
    covers: 'A funded master’s, on campus or online',
    windows: [], next: 'The 2027 round is closed. You had to join an information session in September first.',
    first: 'Watch for the September information sessions. Missing them ended your chance last time.',
    also: ['Barriers to education that you’ve faced', 'Leadership and service in your community'],
    rules: [{ ask: 'age', no: ['o36'], need: 'you to be 35 or under' }],
  },
  {
    id: 'knight', tag: 'Stanford', name: 'Knight-Hennessy Scholars', host: 'Stanford University', to: 'Stanford, USA', short: 'USA',
    places: ['america'], source: 'page', url: 'https://knight-hennessy.stanford.edu/admission/before-you-apply/eligibility',
    covers: 'Tuition, living costs and yearly travel',
    windows: [], next: 'The 2027 round is closed. The next one opens in summer 2027.',
    first: 'Pick a Stanford course. You apply to the course and to the scholarship.',
    also: ['A first degree earned within roughly the last 7 years'],
    rules: [{ ask: 'grade', check: ['22', 'third'], need: 'the very strong record Stanford looks for' }],
  },
  {
    id: 'eth', tag: 'ETH Zurich', name: 'ETH Excellence Scholarship', host: 'ETH Zurich', to: 'Switzerland', short: 'Switzerland',
    places: ['europe'], source: 'page', url: 'https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html', mastersNo: true,
    covers: 'Tuition waiver and CHF 13,500 a semester',
    windows: [], next: 'The last round was open for November 2026 only.',
    first: 'Draft a pre-proposal for your master’s thesis before November.',
    also: ['An ETH master’s taught in your subject'],
    rules: [
      { ask: 'grade', no: ['22', 'third'], check: ['first', '21'], need: 'results in the top 10% of your class' },
      { ask: 'field', check: ['business', 'law', 'arts'], need: 'a subject that ETH teaches' },
    ],
  },
  {
    id: 'hungary', tag: 'Hungary', name: 'Stipendium Hungaricum', host: 'Government of Hungary', to: 'Hungary', short: 'Hungary',
    places: ['europe'], source: 'page', url: 'https://abuja.mfa.gov.hu/en/articles/stipendium-hungaricum-scholarship-20272028-applications-open-until-15-january-2027',
    covers: 'Tuition and a monthly stipend. You pay your own flight',
    windows: [], next: 'Hungary’s form stays open into January, but Nigerians also had to send papers to Abuja by 28 December 2026.',
    first: 'Next time, start with the Abuja deadline. It comes before the online one.',
    also: ['Nomination by Nigeria’s Department of Scholarship Awards'],
    rules: [
      { ask: 'grade', no: ['22', 'third'], need: 'a First or a 2:1' },
      { ask: 'age', no: ['o36'], need: 'you to be 35 or under' },
    ],
  },
];

/** Put what the daily scan confirmed on top of an entry. New dates replace every sentence that mentioned the old ones. */
export function freshen(item, found) {
  if (!found) return { ...item, seen: CHECKED };
  const { seen = CHECKED, proof, doubt, windows, first } = found;
  const moved = windows && { windows, first, next: undefined, varies: undefined };
  return { ...item, ...moved, seen, proof, doubt, ...(proof && { source: 'page' }) };
}
export const SCHOLARSHIPS = LIST.map((item) => freshen(item, UPDATES.items[item.id]));
