// Field checks for the contractor profile. Keys are in the order the fields appear on screen.

export interface ContractorForm {
  companyName: string;
  contactName: string;
  phone: string;
  tradeSpecialization: string;
  yearsInOperation: string;
  teamSize: string;
  hasSafetyCertification: string;
}

const REQUIRED: Array<[keyof ContractorForm, string]> = [
  ['companyName', 'Enter your company name.'],
  ['contactName', 'Enter a contact name.'],
  ['phone', 'Enter a phone number.'],
  ['tradeSpecialization', 'Select your trade specialization.'],
  ['yearsInOperation', 'Select how long you have operated.'],
  ['teamSize', 'Select your team size.'],
  ['hasSafetyCertification', 'Say whether you have a safety certification.'],
];

export function contractorFormErrors(form: ContractorForm, services: string[]): Partial<Record<keyof ContractorForm | 'servicesOffered', string>> {
  const errors: Partial<Record<keyof ContractorForm | 'servicesOffered', string>> = {};
  for (const [key, message] of REQUIRED) {
    if (!form[key].trim()) errors[key] = message;
  }
  if (services.length === 0) errors.servicesOffered = 'Select at least one service you offer.';
  return errors;
}
