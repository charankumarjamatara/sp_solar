import React from 'react';
import { FieldGlobalHeader } from '../field/FieldGlobalHeader';

export interface SalespersonGlobalHeaderProps {
  testID?: string;
}

/**
 * Shared sticky header for the SP Solar Solutions Salesperson portal.
 */
export const SalespersonGlobalHeader: React.FC<SalespersonGlobalHeaderProps> = ({
  testID = 'salesperson-global-header',
}) => (
  <FieldGlobalHeader
    testID={testID}
    portalLabel="Sales & Lead Portal"
    homeRoute="/(salesperson)"
    accessibilityLabel="SP Solar Salesperson Home"
  />
);
