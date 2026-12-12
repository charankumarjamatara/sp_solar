import { LeadSource, PropertyType } from '../../types/admin';

/**
 * Salesperson Panel Constants & Mock Options (Phase 3)
 * Lead records themselves are stored centrally in services/shared/operationsStore.ts
 * so Admin and Salesperson share one single source of truth.
 */

export const SOLAR_INQUIRY_TYPES: string[] = [
  'Grid-Tie Rooftop',
  'Hybrid Solar + Battery',
  'Commercial Net-Metering',
  'Apartment Common-Area Solar',
  'Industrial Shed Solar',
  'Elevated Pergola Solar',
  'Solar Water Heating',
  'AMC / Upgrade Inquiry',
];

export const LEAD_SOURCE_OPTIONS: { label: string; value: LeadSource }[] = [
  { label: 'Field Visit', value: 'FIELD_VISIT' },
  { label: 'Referral', value: 'REFERRAL' },
  { label: 'Website Inquiry', value: 'WEBSITE_INQUIRY' },
  { label: 'Campaign', value: 'CAMPAIGN' },
];

export const PROPERTY_TYPE_OPTIONS: { label: string; value: PropertyType }[] = [
  { label: 'Residential', value: 'RESIDENTIAL' },
  { label: 'Commercial', value: 'COMMERCIAL' },
  { label: 'Industrial', value: 'INDUSTRIAL' },
];
