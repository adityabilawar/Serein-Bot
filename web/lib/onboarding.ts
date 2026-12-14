export type FieldKind = "text" | "textarea" | "select" | "checkbox" | "date" | "file";

export type OnboardingField = {
  id: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  help?: string;
  prefill?: string[];
};

export type OnboardingSection = {
  id: string;
  title: string;
  blurb: string;
  fields: OnboardingField[];
};

const decline = ["Decline to answer", "Yes", "No"];

export const ONBOARDING: OnboardingSection[] = [
  {
    id: "contact",
    title: "Contact and identity",
    blurb: "Used on every application. Confirm anything we filled from your resume or LinkedIn.",
    fields: [
      { id: "legalName", label: "Full legal name", kind: "text", prefill: ["legalName", "name"] },
      { id: "preferredName", label: "Preferred name", kind: "text", prefill: ["preferredName", "name"] },
      { id: "pronouns", label: "Pronouns, or decline", kind: "text" },
      { id: "phone", label: "Phone", kind: "text", prefill: ["phone"] },
      { id: "mailingAddress", label: "Mailing address", kind: "textarea" },
      { id: "city", label: "Current city", kind: "text", prefill: ["city"] },
      { id: "applicationEmail", label: "Email that goes on applications", kind: "text", prefill: ["email"] },
      { id: "portalEmail", label: "Email for creating portal accounts", kind: "text", prefill: ["email"] },
      { id: "linkedin", label: "LinkedIn URL", kind: "text", prefill: ["linkedin"] },
      { id: "github", label: "GitHub URL", kind: "text", prefill: ["github"] },
      { id: "portfolio", label: "Portfolio or personal site", kind: "text", prefill: ["portfolio"] },
    ],
  },
  {
    id: "education",
    title: "Education",
    blurb: "Graduation timing is one of the most common form stops.",
    fields: [
      { id: "school", label: "School", kind: "text", prefill: ["school"] },
      { id: "degree", label: "Degree", kind: "text", prefill: ["degree"] },
      { id: "major", label: "Major", kind: "text", prefill: ["major"] },
      { id: "minor", label: "Minor", kind: "text" },
      { id: "year", label: "Current year", kind: "text" },
      { id: "graduationDate", label: "Exact expected graduation date", kind: "text", prefill: ["graduationDate"] },
      { id: "graduationBackup", label: "Backup graduation date if it might change", kind: "text" },
      { id: "gpa", label: "GPA", kind: "text", prefill: ["gpa"] },
      { id: "creditsNow", label: "Credit hours finished now", kind: "text" },
      { id: "creditsAtStart", label: "Credit hours by the internship start", kind: "text" },
      { id: "testScores", label: "SAT or ACT scores", kind: "text" },
      { id: "highSchoolDiploma", label: "High school diploma", kind: "select", options: ["Yes", "No"] },
      { id: "transcriptOk", label: "Is uploading a transcript OK?", kind: "select", options: ["Yes", "No"] },
      { id: "transcriptFile", label: "Which transcript file, if yes", kind: "text" },
    ],
  },
  {
    id: "authorization",
    title: "Work authorization and legal",
    blurb: "Answer once so forms do not stop for these questions.",
    fields: [
      { id: "citizenship", label: "Citizenship", kind: "text" },
      { id: "otherCitizenships", label: "Any other citizenships", kind: "text" },
      { id: "sponsorshipNow", label: "Need sponsorship now?", kind: "select", options: ["Yes", "No"] },
      { id: "sponsorshipLater", label: "Need sponsorship later?", kind: "select", options: ["Yes", "No"] },
      { id: "backgroundCheck", label: "OK with a background check?", kind: "select", options: ["Yes", "No"] },
      { id: "drugTest", label: "OK with a drug test?", kind: "select", options: ["Yes", "No"] },
      { id: "selectiveService", label: "Selective Service registration (US men)", kind: "select", options: ["Registered", "Not registered", "Not applicable", "Decline"] },
      { id: "clearanceHeld", label: "Security clearance held", kind: "text" },
      { id: "clearanceLost", label: "Ever lost a clearance?", kind: "select", options: ["Yes", "No", "Not applicable"] },
      { id: "clearanceWilling", label: "Willing to get a clearance?", kind: "select", options: ["Yes", "No"] },
      { id: "convictionAnswer", label: "How to answer conviction questions", kind: "textarea" },
      { id: "governmentWork", label: "Ever worked for the government or a government contractor, and what counts?", kind: "textarea" },
      { id: "relatives", label: "Relatives or close relationships at any company?", kind: "textarea" },
      { id: "nda", label: "Signed an NDA, non-compete, or non-solicit?", kind: "textarea" },
      { id: "otherWork", label: "Will you work for another company during the internship?", kind: "select", options: ["Yes", "No"] },
    ],
  },
  {
    id: "availability",
    title: "Availability and pay",
    blurb: "Dates, location, and what to enter when pay is required.",
    fields: [
      { id: "startDate", label: "Earliest start date", kind: "text" },
      { id: "endDate", label: "End date", kind: "text" },
      { id: "coop", label: "Open to a spring or fall co-op?", kind: "select", options: ["Yes", "No", "Spring", "Fall"] },
      { id: "hoursPerWeek", label: "Hours per week", kind: "text" },
      { id: "relocate", label: "Willing to relocate?", kind: "select", options: ["Yes", "No"] },
      { id: "inPerson", label: "Willing to work in person?", kind: "select", options: ["Yes", "No", "Hybrid"] },
      { id: "locationsPrefer", label: "Locations you prefer", kind: "textarea" },
      { id: "locationsSkip", label: "Locations to skip", kind: "textarea" },
      { id: "expectedPay", label: "Expected pay, or what to enter when required", kind: "text" },
      { id: "pastPay", label: "What to enter for past pay", kind: "text" },
      { id: "reasonLeaving", label: "What to enter for reason for leaving", kind: "text" },
    ],
  },
  {
    id: "experience",
    title: "Experience and documents",
    blurb: "Tell the applier which documents and facts to use.",
    fields: [
      { id: "resumeByRole", label: "Which resume to use for which kind of role", kind: "textarea" },
      { id: "employerNames", label: "Past employers that forms should list differently than the resume", kind: "textarea" },
      { id: "skillsConfirm", label: "Skills to confirm, such as languages, ROS, or Docker", kind: "textarea", prefill: ["skills"] },
      { id: "projectLinks", label: "Projects or links for portfolio or video questions", kind: "textarea" },
      { id: "references", label: "References: names and contacts, or skip roles that require them", kind: "textarea" },
    ],
  },
  {
    id: "eeo",
    title: "Voluntary self-identification",
    blurb: "Decline, give answers, or say what to pick when there is no decline option.",
    fields: [
      { id: "gender", label: "Gender", kind: "select", options: decline },
      { id: "race", label: "Race or ethnicity", kind: "select", options: ["Decline to answer", "Provide an answer"] },
      { id: "raceAnswer", label: "Race or ethnicity answer, if providing one", kind: "text" },
      { id: "veteran", label: "Veteran status", kind: "select", options: decline },
      { id: "disability", label: "Disability", kind: "select", options: decline },
      { id: "noDeclineFallback", label: "What to pick when there is no decline option", kind: "text" },
    ],
  },
  {
    id: "consent",
    title: "Consent and policy limits",
    blurb: "These decide when the applier must stop and ask you.",
    fields: [
      { id: "smsOptIn", label: "OK with recruiting texts?", kind: "select", options: ["Yes", "No"] },
      { id: "arbitration", label: "OK with arbitration agreements?", kind: "select", options: ["Yes", "No", "Ask me"] },
      { id: "noAiAttestation", label: "OK with \"no AI used\" attestations?", kind: "select", options: ["Yes", "No", "Ask me"] },
      { id: "eSignature", label: "OK with a typed e-signature?", kind: "select", options: ["Yes", "No"] },
      { id: "eSignatureName", label: "Name to type for an e-signature", kind: "text", prefill: ["legalName", "name"] },
      { id: "createAccounts", label: "OK to create portal accounts and reset passwords?", kind: "select", options: ["Yes", "No", "Ask me"] },
      { id: "captcha", label: "How to handle captchas", kind: "select", options: ["Stop and ask me", "Skip that application", "Wait for me to solve it"] },
    ],
  },
  {
    id: "essays",
    title: "Essays and source",
    blurb: "Short answers the applier may need to write or choose.",
    fields: [
      { id: "writeEssays", label: "OK for the bot to write short essays?", kind: "select", options: ["Yes", "No", "Ask me first"] },
      { id: "heardAbout", label: "What to say for \"how did you hear about us\"", kind: "text" },
      { id: "alwaysSkip", label: "Companies or roles to always skip", kind: "textarea" },
      { id: "reviewFirst", label: "Review each application first, or submit automatically?", kind: "select", options: ["Review each application first", "Submit automatically"] },
    ],
  },
];

export const ALL_FIELD_IDS = ONBOARDING.flatMap((section) => section.fields.map((field) => field.id));
