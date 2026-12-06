// Sample usage analytics for the admin dashboard. Replace with Copilot Studio
// analytics (conversation transcripts / Dataverse) or the telemetry sink before release.

export type DailyVolume = { date: string; answered: number; unanswered: number };
export type TopicStat = { topic: string; questions: number; unanswered: number; satisfaction: number };
export type ContentGap = { question: string; topic: string; asks: number; fix: string; target: "sharepoint" | "new-source" };
export type Recommendation = { title: string; detail: string; impact: "High" | "Medium" | "Low" };

export const analyticsPeriod = "Last 30 days";

export const usageTotals = {
  totalUsers: 1284,
  usersChange: 9,
  activeUsers: 842,
  newUsers: 126,
  questions: 9436,
  questionsChange: 18,
  unanswered: 612,
  unansweredChangePts: -1.2,
  satisfaction: 87,
  satisfactionChangePts: 3,
  ratedAnswers: 2318,
  avgResponseSeconds: 4.2,
  p95ResponseSeconds: 9.8,
  handoffs: 214,
  translatedShare: 14,
};

export const dailyVolume: DailyVolume[] = [
  { date: "2026-11-23", answered: 268, unanswered: 22 },
  { date: "2026-11-24", answered: 341, unanswered: 27 },
  { date: "2026-11-25", answered: 362, unanswered: 25 },
  { date: "2026-11-26", answered: 355, unanswered: 24 },
  { date: "2026-11-27", answered: 318, unanswered: 21 },
  { date: "2026-11-28", answered: 96, unanswered: 8 },
  { date: "2026-11-29", answered: 71, unanswered: 6 },
  { date: "2026-11-30", answered: 352, unanswered: 23 },
  { date: "2026-12-01", answered: 394, unanswered: 26 },
  { date: "2026-12-02", answered: 410, unanswered: 24 },
  { date: "2026-12-03", answered: 386, unanswered: 22 },
  { date: "2026-12-04", answered: 371, unanswered: 19 },
  { date: "2026-12-05", answered: 104, unanswered: 7 },
  { date: "2026-12-06", answered: 63, unanswered: 4 },
];

export const topicStats: TopicStat[] = [
  { topic: "Leave & time off", questions: 2140, unanswered: 96, satisfaction: 91 },
  { topic: "Travel & expense", questions: 1620, unanswered: 118, satisfaction: 86 },
  { topic: "Cab & office transport", questions: 1310, unanswered: 64, satisfaction: 89 },
  { topic: "IT & security", questions: 1080, unanswered: 87, satisfaction: 71 },
  { topic: "Benefits & insurance", questions: 760, unanswered: 137, satisfaction: 68 },
];

export const contentGaps: ContentGap[] = [
  { question: "Does parental leave apply to adoption?", topic: "Leave & time off", asks: 48, fix: "Add an adoption section to Revantage_Leave_and_Time_Off_Policy.docx", target: "sharepoint" },
  { question: "How do I claim internet costs when working from home?", topic: "Travel & expense", asks: 41, fix: "Add a WFH reimbursement clause to the Travel and Expense policy", target: "sharepoint" },
  { question: "Can I add my parents to health insurance?", topic: "Benefits & insurance", asks: 37, fix: "No source covers parental top-ups. Upload the insurance plan document", target: "new-source" },
  { question: "What is the weekend cab cutoff for late shifts?", topic: "Cab & office transport", asks: 33, fix: "Add weekend timings to the Cab and Office Transport policy", target: "sharepoint" },
  { question: "How do I get a visitor pass for the office?", topic: "Workplace access", asks: 22, fix: "Add a visitor section to the Hybrid Work and Workplace Access policy", target: "sharepoint" },
];

export const recommendations: Recommendation[] = [
  { title: "Add a benefits source", detail: "Benefits & insurance has an 18% unanswered rate and 68% satisfaction, the lowest of any topic.", impact: "High" },
  { title: "Refresh IT & security answers", detail: "71% satisfaction. Thumbs-down comments mention outdated password and VPN steps.", impact: "High" },
  { title: "Close the top 5 content gaps", detail: "These 5 questions account for 181 unanswered asks, about 30% of all unanswered questions.", impact: "Medium" },
  { title: "Watch the 10–11 AM peak", detail: "Response time p95 reaches 9.8s at the weekday morning peak. Check Copilot Studio capacity.", impact: "Low" },
];
