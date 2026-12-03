export const DEGREES = ["BTech", "MTech", "MBA", "Other"] as const;
export type Degree = typeof DEGREES[number];
export type Study = { degree: Degree; year: number };
export function yearsForDegree(degree: Degree): number[] {
  const count = degree === "BTech" ? 4 : degree === "Other" ? 6 : 2;
  return Array.from({ length: count }, (_, i) => i + 1);
}
export function validStudy(study: Study): boolean {
  return yearsForDegree(study.degree).includes(study.year);
}
export function studyGuidance(study?: Study): string {
  if (!study) return "";
  const stage = study.degree === "BTech"
    ? ["Introductory fundamentals and simple examples; assume no internships or advanced coursework.", "Developing fundamentals, basic problem solving and small coursework projects.", "Applied problem solving, intermediate concepts, projects and internship preparation.", "Placement-ready questions, integrated concepts, capstone projects and entry-level job scenarios."][study.year - 1]
    : study.year === 1
      ? "Early programme stage: foundational concepts, coursework and realistic beginner scenarios."
      : "Later programme stage: applied concepts, projects and placement-oriented scenarios.";
  return `Education: ${study.degree}, year ${study.year}. ${stage ?? "Match the student's current study stage."} ${study.degree === "MTech" ? "Use postgraduate technical depth relevant to the chosen job role." : study.degree === "MBA" ? "Use management, business and analytical context relevant to the chosen job role." : ""} Education stage takes priority over experience level when choosing difficulty. Do not assume professional experience; accept coursework, personal projects or student-team examples. Keep the selected round, but simplify its scope for early years.`;
}

export const ROLE_CATALOG = [
  "SDE", "Software Engineer", "Frontend Developer", "Backend Developer", "Full Stack Developer", "Mobile App Developer", "Android Developer", "iOS Developer", "Game Developer", "Embedded Systems Engineer", "Data Analyst", "Business Analyst", "Data Scientist", "Data Engineer", "Machine Learning Engineer", "AI Engineer", "Cloud Engineer", "DevOps Engineer", "Site Reliability Engineer", "Cybersecurity Analyst", "Network Engineer", "QA Engineer", "Automation Test Engineer", "Database Administrator", "Product Manager", "Project Manager", "Program Manager", "Scrum Master", "UX Designer", "UI Designer", "Graphic Designer", "UX Researcher", "Marketing Manager", "Digital Marketing Specialist", "SEO Specialist", "Content Writer", "Social Media Manager", "Sales Executive", "Business Development Executive", "Customer Success Manager", "HR Executive", "Recruiter", "Financial Analyst", "Investment Analyst", "Accountant", "Auditor", "Operations Manager", "Supply Chain Analyst", "Consultant", "Management Consultant", "Mechanical Engineer", "Civil Engineer", "Electrical Engineer", "Electronics Engineer", "Chemical Engineer", "Biomedical Engineer", "Robotics Engineer", "Architect", "Teacher", "Research Assistant", "Registered Nurse", "Pharmacist", "Legal Associate", "Hospitality Manager", "Public Relations Specialist", "Banking Associate", "Insurance Analyst", "Actuarial Analyst", "Agricultural Engineer", "Environmental Engineer", "Technical Writer", "Support Engineer", "Logistics Coordinator", "Business Intelligence Analyst", "Risk Analyst", "Retail Manager", "Entrepreneur"
];
export function roleSuggestions(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ROLE_CATALOG.filter((r) => r.toLowerCase().includes(q))
    .sort((a, b) => Number(b.toLowerCase().startsWith(q)) - Number(a.toLowerCase().startsWith(q)))
    .slice(0, 8);
}