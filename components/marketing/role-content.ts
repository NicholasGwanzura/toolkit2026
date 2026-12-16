import type { RolePageProps } from '@/components/marketing/RolePage';
import { SELF_SIGNUP_OPEN } from '@/lib/signup-config';

export const TECHNICIANS: RolePageProps = {
  roleLabel: "For Technicians",
  heading: "Get on the National Technician Registry",
  lead: "A public, verifiable registration that clients and suppliers can check, with the field tools to log your work and request certificates.",
  image: {
    src: '/images/site/technician-servicing-ac.webp',
    alt: 'A technician kneeling beside an outdoor air conditioning unit with a manifold gauge set connected',
  },
  register: (
    SELF_SIGNUP_OPEN.technician
      ? { href: '/join/technician', label: 'Register as a Technician' }
      : { href: '/contact', label: 'Request Technician Onboarding' }
  ),
  signInHref: "/login?next=/dashboard",
  features: [
    { title: 'Commercial Refrigeration Sizing Tool', body: 'Size cold rooms and freezers, choose matching equipment and give your client a PDF report. Includes the Refrigerant Database.' },
    { title: 'Registry Listing', body: 'Appear in the national technician registry with a credential that clients and suppliers can verify by name, registration number or QR code.' },
    { title: 'Field Toolkit', body: 'Scan equipment nameplates, work through installation checklists, keep a gas register, record installations and annotate photo notes.' },
    { title: 'Job Planner', body: 'Plan, start and complete jobs, and log refrigerant use against each one.' },
    { title: 'Certificates of Conformity', body: 'Request a CoC for completed commercial and industrial work and track your certifications and renewals.' },
    { title: 'Learning Hub, Events and Safety', body: 'Take courses, follow the events calendar, and use the Safety and Incident Reports. Eligible work earns rewards.' },
  ],
  benefits: [
    { title: 'Comply with SI 49 of 2023', body: 'Registration is how Zimbabwe tracks who may handle controlled refrigerants.' },
    { title: 'Be Verifiable', body: 'Suppliers check your status before selling you refrigerant, and clients can check it before hiring you.' },
    { title: 'Support Montreal Protocol and Kigali Obligations', body: 'Your gas logs and certificates feed the national records Zimbabwe reports against.' },
  ],
  steps: [
    { title: 'Apply', body: 'Submit your details, credentials and experience, then confirm your email.' },
    { title: 'HEVACRAZ Review', body: 'HEVACRAZ reviews your application and recommends it to the National Ozone Unit.' },
    { title: 'NOU Final Approval', body: 'The National Ozone Unit makes the final decision. Approved accounts can sign in straight away.' },
  ],
  stepsNote: "Review usually takes about 5 working days. You are emailed the decision.",
  closing: { title: 'Ready to Register?', body: 'Apply online. Approval is by HEVACRAZ and the National Ozone Unit.' },
};

export const STUDENTS: RolePageProps = {
  roleLabel: "For Students",
  heading: "Start Your RAC Career on the National Registry",
  lead: "Polytechnic students in refrigeration and air conditioning can register, take courses and exams, and build the record they will carry into technician registration.",
  image: {
    src: '/images/site/about-team-rooftop.webp',
    alt: 'HVAC-R technicians working together on a rooftop installation',
  },
  register: (
    SELF_SIGNUP_OPEN.student
      ? { href: '/join/student', label: 'Register as a Student' }
      : { href: '/contact', label: 'Request Student Registration' }
  ),
  signInHref: "/login?next=/dashboard",
  features: [
    { title: 'Learning Hub', body: 'Browse approved courses, enrol, download course materials and sit course exams.' },
    { title: 'Certifications', body: 'Track the courses and certifications you complete as a student.' },
    { title: 'Refrigerant Database', body: 'Look up refrigerants, their safety class and GWP, and identify unknown gases.' },
    { title: 'Safety and Incident Reports', body: 'Health and safety guidance for refrigerants, and incident reporting.' },
    { title: 'Training Events', body: 'See upcoming HEVACRAZ training sessions and international days on the events calendar.' },
  ],
  benefits: [
    { title: 'A Head Start on Registration', body: 'Courses and CPD credits earned as a student count when you apply for technician registration after graduating.' },
    { title: 'Learn Safe Practice Early', body: 'Work with the same safety data and refrigerant guidance registered technicians use.' },
    { title: 'Know Where You Stand', body: 'Students do not request or issue Certificates of Conformity. Those are for registered technicians and contractors on commercial and industrial jobs.' },
  ],
  steps: [
    { title: 'Apply', body: 'Submit your details with your student ID card or enrolment letter, then confirm your email.' },
    { title: 'HEVACRAZ Review', body: 'HEVACRAZ checks your student ID and college.' },
    { title: 'Start Learning', body: 'Once approved, sign in to enrol in courses and use the Learning Hub.' },
  ],
  stepsNote: "Review usually takes about 2 working days. You are emailed the decision.",
  closing: { title: 'Ready to Register as a Student?', body: 'Apply online with your student ID.' },
};

export const SUPPLIERS: RolePageProps = {
  roleLabel: "For Suppliers",
  heading: "Verify Every Buyer Before You Sell Refrigerant",
  lead: "Registered suppliers check buyer certification before each sale, order stock through two-step approval and keep the records the National Ozone Unit asks for.",
  image: {
    src: '/images/site/supplier-id-check.webp',
    alt: "A shop assistant at a refrigerant supply counter checking a technician's digital ID on a tablet",
  },
  register: (
    SELF_SIGNUP_OPEN.supplier
      ? { href: '/supplier-register', label: 'Register as a Supplier' }
      : { href: '/contact', label: 'Request Supplier Onboarding' }
  ),
  signInHref: "/login?next=/suppliers",
  features: [
    { title: 'Verify Buyer', body: 'Look up a buyer by registration number, QR code or name. The result shows live certification status and authorised refrigerant classes.' },
    { title: 'Gas Reorders and Quota', body: 'Submit refrigerant reorders and follow the HEVACRAZ and NOU approvals, with your remaining import quota shown.' },
    { title: 'Supply Reports', body: 'Sales you record in your ledger become your NOU supply report.' },
    { title: 'Supplier Compliance', body: 'File monthly returns and receive compliance certificates digitally.' },
    { title: 'Approved Supplier Listing', body: 'Technicians, buyers and NOU officers can confirm your company is on the national register.' },
    { title: 'Rewards and Refrigerant Database', body: 'Earn rewards for verified sales to registered technicians, and use the refrigerant database and events calendar.' },
  ],
  benefits: [
    { title: 'Comply with SI 49 of 2023', body: 'Supplying controlled refrigerants requires registration with the National Ozone Unit.' },
    { title: 'Sell Within Montreal Protocol and Kigali Controls', body: 'Buyer checks keep your sales within the controls Zimbabwe reports against.' },
    { title: 'Avoid Sanctions', body: 'Checking buyers lowers the risk of selling to unregistered people.' },
    { title: 'Nothing to Compile at Month End', body: 'Recorded sales are your report, and each verification and reorder leaves an audit trail.' },
  ],
  steps: [
    { title: 'Apply with Company Documents', body: 'Upload your Certificate of Incorporation, ZIMRA tax clearance and proof of business address, plus an import permit if you import. Each file can be up to 5 MB.' },
    { title: 'HEVACRAZ Review', body: 'HEVACRAZ reviews your documents, including a site visit, and recommends your application to the National Ozone Unit.' },
    { title: 'NOU Final Approval', body: 'The National Ozone Unit makes the final decision. You are emailed the outcome.' },
  ],
  stepsNote: "Review takes up to 10 working days.",
  closing: { title: 'Ready to Register Your Company?', body: 'Apply online with your company documents.' },
};

export const CONTRACTORS: RolePageProps = {
  roleLabel: "For Contractors",
  heading: "Run Compliant HVAC-R Jobs and Hire Verified Technicians",
  lead: "Plan installations, keep refrigerant records, request certificates for completed work and check technician registration before you award it.",
  image: {
    src: '/images/site/cold-room-install.webp',
    alt: 'Two workers fitting insulated wall panels for a cold room in a warehouse',
  },
  register: (
    SELF_SIGNUP_OPEN.contractor
      ? { href: '/join/contractor', label: 'Register as a Contractor' }
      : { href: '/contact', label: 'Request Contractor Onboarding' }
  ),
  signInHref: "/login?next=/dashboard",
  features: [
    { title: 'Commercial Refrigeration Sizing Tool', body: 'Size cold rooms and freezers, choose matching equipment and give your client a PDF report. Includes the Refrigerant Database.' },
    { title: 'Job Planner', body: 'Plan, start and complete jobs, and log installations and refrigerant use.' },
    { title: 'Field Toolkit', body: 'Scan equipment nameplates, use installation checklists, keep a gas register and annotate photo notes.' },
    { title: 'Certificates of Conformity', body: 'Request a CoC for completed commercial and industrial work and track your certifications.' },
    { title: 'Verify Technicians', body: 'Check a technician by name, registration number or QR code, with live certification status, before you hire.' },
    { title: 'Learning Hub, Events and Safety', body: 'Courses, the events calendar, the Safety and Incident Reports. Eligible work earns rewards.' },
  ],
  benefits: [
    { title: 'Comply with SI 49 of 2023', body: 'Keep refrigerant handling and completed work on the national record.' },
    { title: 'Hire with Evidence', body: 'Registration status is checked against the registry, not a photocopy.' },
    { title: 'Certificates for Clients', body: 'A CoC for a commercial or industrial job can be verified publicly, which gives clients proof the work was done by registered people.' },
    { title: 'Support Montreal Protocol and Kigali Obligations', body: 'Your job and gas records contribute to the national figures Zimbabwe reports.' },
  ],
  steps: [
    { title: 'Apply', body: 'Submit your business and trade details, then confirm your email.' },
    { title: 'HEVACRAZ Review', body: 'HEVACRAZ reviews your application and recommends it to the National Ozone Unit.' },
    { title: 'NOU Final Approval', body: 'The National Ozone Unit makes the final decision. Approved accounts can sign in straight away.' },
  ],
  stepsNote: "Review usually takes about 5 working days. You are emailed the decision.",
  closing: { title: 'Ready to Register Your Business?', body: 'Apply online. Approval is by HEVACRAZ and the National Ozone Unit.' },
};
